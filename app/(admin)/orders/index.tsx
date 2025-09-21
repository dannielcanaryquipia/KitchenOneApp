import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import Card from '../../../components/common/Card';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../../constants';
import { formatCurrency, formatDate } from '../../../lib/utils';
import { Order, OrderStatus } from '../../../lib/types';

export default function AdminOrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | OrderStatus>('all');
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const ITEMS_PER_PAGE = 20;

  const transformOrder = (raw: any): Order => ({
    ...raw,
    user: Array.isArray(raw.profiles) ? raw.profiles[0] : raw.profiles,
    delivery_address: Array.isArray(raw.delivery_address) ? raw.delivery_address[0] : raw.delivery_address,
    user_id: raw.user_id ?? '',
    delivery_address_id: raw.delivery_address_id ?? '',
    updated_at: raw.updated_at ?? '',
  });

  const loadOrders = async (reset = false) => {
    try {
      setLoading(true);
      const currentPage = reset ? 0 : page;
      const offset = currentPage * ITEMS_PER_PAGE;

      console.log('Admin: Loading orders with filter:', selectedFilter);
      console.log('Admin: Page:', currentPage, 'Offset:', offset);

      let query = supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          status,
          payment_status,
          payment_method,
          created_at,
          user_id,
          delivery_address:addresses(full_address)
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + ITEMS_PER_PAGE - 1);

      if (selectedFilter !== 'all') {
        query = query.eq('status', selectedFilter);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Admin: Database error:', error);
        throw error;
      }

      console.log('Admin: Orders loaded:', data?.length || 0);
      console.log('Admin: Raw data:', data);
      
      // Now fetch user profiles separately
      if (data && data.length > 0) {
        const userIds = data.map(order => order.user_id);
        console.log('Admin: Fetching profiles for user IDs:', userIds);
        
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, phone_number')
          .in('id', userIds);
        
        if (profilesError) {
          console.error('Admin: Profiles error:', profilesError);
        } else {
          console.log('Admin: Profiles loaded:', profilesData?.length || 0);
        }
        
        // Create a map of user_id to profile data
        const profilesMap = new Map();
        profilesData?.forEach(profile => {
          profilesMap.set(profile.id, profile);
        });
        
        // Combine orders with profile data
        const ordersWithProfiles = data.map(order => ({
          ...order,
          profiles: profilesMap.get(order.user_id) || null
        }));
        
        data?.forEach(order => {
          const profile = profilesMap.get(order.user_id);
          console.log('Admin: Order:', {
            id: order.id,
            status: order.status,
            user: profile?.full_name || 'Unknown',
            amount: order.total_amount,
            created: order.created_at
          });
        });

        if (reset) {
          setOrders(ordersWithProfiles.map(transformOrder));
          setPage(0);
        } else {
          setOrders(prev => [...prev, ...ordersWithProfiles.map(transformOrder)]);
          setPage(currentPage + 1);
        }
      } else {
        if (reset) {
          setOrders([]);
          setPage(0);
        }
      }

      setHasMore((data?.length || 0) === ITEMS_PER_PAGE);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      console.log('Admin: Updating order status:', orderId, 'to', newStatus);
      
      const { error } = await supabase
        .from('orders')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) {
        console.error('Admin: Error updating order status:', error);
        throw error;
      }

      console.log('Admin: Order status updated successfully');

      // Update local state
      setOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { ...order, status: newStatus } 
            : order
        )
      );

      Alert.alert('Success', `Order status updated to ${newStatus}`);
    } catch (error) {
      console.error('Admin: Error updating order status:', error);
      Alert.alert('Error', 'Failed to update order status');
    }
  };

  const verifyPayment = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ payment_status: 'Verified' })
        .eq('id', orderId);

      if (error) throw error;

      // Update local state
      setOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { ...order, payment_status: 'Verified' } 
            : order
        )
      );

      Alert.alert('Success', 'Payment verified successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to verify payment');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders(true);
    setRefreshing(false);
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'Pending':
        return Colors.warning;
      case 'Preparing':
        return Colors.primary;
      case 'Ready for Pickup':
        return Colors.info;
      case 'Out for Delivery':
        return Colors.info;
      case 'Delivered':
        return Colors.success;
      case 'Cancelled':
        return Colors.error;
      default:
        return Colors.textSecondary;
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return Colors.warning;
      case 'Verified':
        return Colors.success;
      case 'Paid':
        return Colors.success;
      case 'Failed':
        return Colors.error;
      default:
        return Colors.textSecondary;
    }
  };

  const renderOrderItem = (order: Order) => {
    console.log('Admin: Rendering order:', order.id, order.status, order.user?.full_name);
    
    return (
      <Card key={order.id} style={styles.orderCard}>
        <TouchableOpacity
          onPress={() => router.push({ pathname: '/(admin)/orders/[id]', params: { id: order.id } })}
          style={styles.orderHeader}
        >
          <View style={styles.orderInfo}>
            <Text style={styles.orderId}>#{order.id.slice(0, 8)}</Text>
            <Text style={styles.orderCustomer}>
              {order.user?.full_name || 'Unknown Customer'}
            </Text>
            <Text style={styles.orderDate}>{formatDate(order.created_at)}</Text>
          </View>
          <View style={styles.orderStatus}>
            <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
              {order.status}
            </Text>
            <Text style={[styles.paymentStatus, { color: getPaymentStatusColor(order.payment_status) }]}>
              {order.payment_status}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.orderDetails}>
          <Text style={styles.orderAddress}>
            📍 {order.delivery_address?.full_address || 'No address'}
          </Text>
          <Text style={styles.orderPayment}>
            💳 {order.payment_method} • {formatCurrency(order.total_amount)}
          </Text>
        </View>

        {/* Order Actions */}
        <View style={styles.orderActions}>
          {order.status === 'Preparing' && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => updateOrderStatus(order.id, 'Ready for Pickup')}
            >
              <Ionicons name="checkmark-circle-outline" size={16} color={Colors.success} />
              <Text style={styles.actionButtonText}>Ready for Pickup</Text>
            </TouchableOpacity>
          )}
          
          {order.status === 'Pending' && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => updateOrderStatus(order.id, 'Preparing')}
            >
              <Ionicons name="restaurant-outline" size={16} color={Colors.primary} />
              <Text style={styles.actionButtonText}>Start Preparing</Text>
            </TouchableOpacity>
          )}
          
          {order.status === 'Ready for Pickup' && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => updateOrderStatus(order.id, 'Out for Delivery')}
            >
              <Ionicons name="bicycle-outline" size={16} color={Colors.warning} />
              <Text style={styles.actionButtonText}>Assign to Delivery</Text>
            </TouchableOpacity>
          )}
        </View>
      </Card>
    );
  };

  useEffect(() => {
    loadOrders(true);
  }, [selectedFilter]);

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading orders..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Management</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Order Summary */}
      <View style={styles.orderSummary}>
        <Text style={styles.summaryText}>
          Showing {selectedFilter === 'all' ? 'all' : selectedFilter} orders ({orders.length} total)
        </Text>
        <Text style={styles.summarySubtext}>
          Pending: {orders.filter(o => o.status === 'Pending').length} | 
          Preparing: {orders.filter(o => o.status === 'Preparing').length}
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'all' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('all')}
            >
              <Text style={[styles.filterText, selectedFilter === 'all' && styles.activeFilterText]}>
                All ({orders.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'Pending' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('Pending')}
            >
              <Text style={[styles.filterText, selectedFilter === 'Pending' && styles.activeFilterText]}>
                Pending ({orders.filter(o => o.status === 'Pending').length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'Preparing' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('Preparing')}
            >
              <Text style={[styles.filterText, selectedFilter === 'Preparing' && styles.activeFilterText]}>
                Preparing ({orders.filter(o => o.status === 'Preparing').length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'Ready for Pickup' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('Ready for Pickup')}
            >
              <Text style={[styles.filterText, selectedFilter === 'Ready for Pickup' && styles.activeFilterText]}>
                Ready ({orders.filter(o => o.status === 'Ready for Pickup').length})
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Orders List */}
        {orders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptyMessage}>
              {selectedFilter === 'all' 
                ? "No orders have been placed yet."
                : `No ${selectedFilter} orders found.`
              }
            </Text>
          </View>
        ) : (
          <View style={styles.ordersList}>
            {orders.map(renderOrderItem)}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    paddingBottom: Layout.spacing.medium,
    backgroundColor: Colors.surface,
  },
  backButton: {
    padding: Layout.spacing.small,
  },
  headerTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  content: {
    flex: 1,
  },
  filterContainer: {
    paddingHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  filterTab: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    marginRight: Layout.spacing.small,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  activeFilterTab: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  activeFilterText: {
    color: Colors.white,
  },
  ordersList: {
    paddingHorizontal: Layout.screenPadding,
  },
  orderCard: {
    marginBottom: Layout.spacing.medium,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  orderInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 2,
  },
  orderCustomer: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  orderDate: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
  },
  orderStatus: {
    alignItems: 'flex-end',
  },
  statusText: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
    marginBottom: 2,
  },
  paymentStatus: {
    fontSize: Layout.fontSize.xs,
    fontWeight: '500',
  },
  orderDetails: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Layout.spacing.small,
    marginBottom: Layout.spacing.small,
  },
  orderAddress: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  orderPayment: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  orderActions: {
    flexDirection: 'row',
    gap: Layout.spacing.small,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Layout.spacing.small,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.primary + '20',
    borderRadius: Layout.borderRadius.small,
  },
  actionButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.primary,
    fontWeight: '600',
    marginLeft: Layout.spacing.small,
  },
  verifyButton: {
    backgroundColor: Colors.success + '20',
  },
  verifyButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.success,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 60,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
  },
  emptyMessage: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  orderSummary: {
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  summaryText: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
  },
  summarySubtext: {
    fontSize: Layout.fontSize.small,
    color: Colors.textTertiary,
    marginTop: Layout.spacing.small,
  },
}); 