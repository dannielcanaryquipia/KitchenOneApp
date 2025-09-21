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
import { supabase } from '../../lib/supabase';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../constants';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Order, OrderStatus } from '../../lib/types';

export default function RiderDashboardScreen() {
  const [assignedOrders, setAssignedOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'active' | 'completed'>('all');

  const loadAssignedOrders = async () => {
    try {
      setLoading(true);
      
      console.log('Delivery: Loading assigned orders...');
      
      // Load orders that are ready for delivery, out for delivery, or completed
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          status,
          payment_status,
          payment_method,
          created_at,
          updated_at,
          customer_notes,
          user_id,
          delivery_address:addresses(full_address, label)
        `)
        .in('status', ['Ready for Pickup', 'Out for Delivery', 'Delivered'])
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Delivery: Error loading orders:', error);
        throw error;
      }

      console.log('Delivery: Orders loaded:', data?.length || 0);
      
      // Fetch user profiles separately
      if (data && data.length > 0) {
        const userIds = data.map(order => order.user_id);
        console.log('Delivery: Fetching profiles for user IDs:', userIds);
        
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, phone_number')
          .in('id', userIds);
        
        if (profilesError) {
          console.error('Delivery: Profiles error:', profilesError);
        } else {
          console.log('Delivery: Profiles loaded:', profilesData?.length || 0);
        }
        
        // Create a map of user_id to profile data
        const profilesMap = new Map();
        profilesData?.forEach(profile => {
          profilesMap.set(profile.id, profile);
        });
        
        // Combine orders with profile data
        const ordersWithProfiles = data.map(order => ({
          ...order,
          user: profilesMap.get(order.user_id) || null
        }));
        
        ordersWithProfiles.forEach(order => {
          console.log('Delivery: Order:', {
            id: order.id,
            status: order.status,
            user: order.user?.full_name || 'Unknown',
            amount: order.total_amount
          });
        });

        setAssignedOrders(ordersWithProfiles.map(transformOrder));
      } else {
        setAssignedOrders([]);
      }
    } catch (error) {
      console.error('Error loading assigned orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const transformOrder = (raw: any): Order => ({
    ...raw,
    user: Array.isArray(raw.user) ? raw.user[0] : raw.user,
    delivery_address: Array.isArray(raw.delivery_address) ? raw.delivery_address[0] : raw.delivery_address,
    user_id: raw.user_id ?? '',
    delivery_address_id: raw.delivery_address_id ?? '',
    updated_at: raw.updated_at ?? '',
  });

  const updateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', orderId);

      if (error) throw error;

      // Update local state
      setAssignedOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { ...order, status: newStatus } 
            : order
        )
      );

      Alert.alert('Success', `Order status updated to ${newStatus}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to update order status');
    }
  };

  const acceptOrder = async (orderId: string) => {
    try {
      console.log('Delivery: Accepting order:', orderId);
      
      const { error } = await supabase
        .from('orders')
        .update({ 
          status: 'Out for Delivery',
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) {
        console.error('Delivery: Error accepting order:', error);
        throw error;
      }

      console.log('Delivery: Order accepted successfully');

      // Update local state
      setAssignedOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { ...order, status: 'Out for Delivery' } 
            : order
        )
      );

      Alert.alert('Success', 'Order accepted for delivery');
    } catch (error) {
      console.error('Delivery: Failed to accept order:', error);
      Alert.alert('Error', 'Failed to accept order');
    }
  };

  const completeDelivery = async (orderId: string) => {
    try {
      console.log('Delivery: Completing delivery for order:', orderId);
      
      const { error } = await supabase
        .from('orders')
        .update({ 
          status: 'Delivered',
          actual_delivery_time: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) {
        console.error('Delivery: Error completing delivery:', error);
        throw error;
      }

      console.log('Delivery: Delivery completed successfully');

      // Update local state
      setAssignedOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { ...order, status: 'Delivered' } 
            : order
        )
      );

      Alert.alert('Success', 'Delivery completed successfully');
    } catch (error) {
      console.error('Delivery: Failed to complete delivery:', error);
      Alert.alert('Error', 'Failed to complete delivery');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAssignedOrders();
    setRefreshing(false);
  };

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'Ready for Pickup':
        return Colors.warning;
      case 'Out for Delivery':
        return Colors.primary;
      case 'Delivered':
        return Colors.success;
      default:
        return Colors.textSecondary;
    }
  };

  const renderOrderItem = (order: Order) => (
    <Card key={order.id} style={styles.orderCard}>
    <TouchableOpacity
        onPress={() => router.push(`/(delivery)/order/${order.id}`)}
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
        </View>
      </TouchableOpacity>

      <View style={styles.orderDetails}>
        <Text style={styles.orderAddress}>
          📍 {order.delivery_address?.full_address || 'No address'}
          </Text>
        <Text style={styles.orderPayment}>
          💰 {formatCurrency(order.total_amount)}
        </Text>
      </View>

      <View style={styles.orderActions}>
        {order.status === 'Ready for Pickup' && (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => acceptOrder(order.id)}
          >
            <Ionicons name="checkmark-circle-outline" size={16} color={Colors.primary} />
            <Text style={styles.actionButtonText}>Accept Delivery</Text>
          </TouchableOpacity>
        )}
        
        {order.status === 'Out for Delivery' && (
          <TouchableOpacity
            style={[styles.actionButton, styles.completeButton]}
            onPress={() => completeDelivery(order.id)}
          >
            <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
            <Text style={styles.completeButtonText}>Complete Delivery</Text>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  );

  useEffect(() => {
    console.log('Delivery: Component mounted, loading orders...');
    loadAssignedOrders();
  }, []);

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading orders..." />;
  }

  console.log('Delivery: Rendering dashboard with orders:', assignedOrders.length);
  console.log('Delivery: Selected filter:', selectedFilter);
  
  const filteredOrders = selectedFilter === 'all' 
    ? assignedOrders 
    : selectedFilter === 'active'
    ? assignedOrders.filter(o => o.status === 'Out for Delivery')
    : assignedOrders.filter(o => o.status === 'Delivered');

  console.log('Delivery: Filtered orders count:', filteredOrders.length);
  console.log('Delivery: Orders by status:', {
    ready: assignedOrders.filter(o => o.status === 'Ready for Pickup').length,
    active: assignedOrders.filter(o => o.status === 'Out for Delivery').length,
    delivered: assignedOrders.filter(o => o.status === 'Delivered').length,
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Delivery Dashboard</Text>
        <TouchableOpacity 
          style={styles.profileButton}
          onPress={() => router.push('/(delivery)/profile')}
        >
          <Ionicons name="person-circle-outline" size={24} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Stats Cards */}
      <View style={styles.statsContainer}>
          <Card style={styles.statCard}>
          <Text style={styles.statNumber}>{assignedOrders.length}</Text>
          <Text style={styles.statLabel}>Total Orders</Text>
          </Card>
          <Card style={styles.statCard}>
          <Text style={styles.statNumber}>
            {assignedOrders.filter(o => o.status === 'Out for Delivery').length}
          </Text>
            <Text style={styles.statLabel}>Active Deliveries</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statNumber}>
              {assignedOrders.filter(o => o.status === 'Delivered').length}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </Card>
      </View>

        {/* Filter Tabs */}
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'all' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('all')}
            >
              <Text style={[styles.filterText, selectedFilter === 'all' && styles.activeFilterText]}>
                All ({assignedOrders.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'active' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('active')}
            >
              <Text style={[styles.filterText, selectedFilter === 'active' && styles.activeFilterText]}>
                Active ({assignedOrders.filter(o => o.status === 'Out for Delivery').length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'completed' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('completed')}
            >
              <Text style={[styles.filterText, selectedFilter === 'completed' && styles.activeFilterText]}>
                Completed ({assignedOrders.filter(o => o.status === 'Delivered').length})
              </Text>
            </TouchableOpacity>
      </ScrollView>
        </View>

      {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="bicycle-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptyMessage}>
              {selectedFilter === 'all' 
                ? "No orders are ready for delivery."
                : `No ${selectedFilter} orders found.`
              }
            </Text>
          </View>
        ) : (
          <View style={styles.ordersList}>
            {filteredOrders.map(renderOrderItem)}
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
  headerTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  profileButton: {
    padding: Layout.spacing.small,
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
    gap: Layout.spacing.small,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
  },
  statNumber: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: Layout.spacing.xs,
  },
  statLabel: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    textAlign: 'center',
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
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.primary + '20',
    borderRadius: Layout.borderRadius.small,
    gap: 4,
  },
  actionButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.primary,
    fontWeight: '600',
  },
  completeButton: {
    backgroundColor: Colors.success + '20',
  },
  completeButtonText: {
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
}); 