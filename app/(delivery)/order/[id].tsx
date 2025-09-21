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
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import Card from '../../../components/common/Card';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../../constants';
import { formatCurrency, formatDate, formatCustomizationDetails } from '../../../lib/utils';
import { Order, OrderStatus, Profile } from '../../../lib/types';

// Partial Profile type for delivery view (only needed fields)
interface CustomerProfile {
  id: string;
  full_name?: string;
  phone_number?: string;
}

// Partial Address type for delivery view
interface DeliveryAddress {
  full_address: string;
  label?: string;
}

// Order type for delivery view with profile data
interface OrderWithProfile {
  id: string;
  user_id: string;
  delivery_address_id: string;
  total_amount: number;
  status: OrderStatus;
  payment_method?: string;
  payment_status: string;
  order_notes?: string;
  created_at: string;
  updated_at: string;
  proof_of_payment_url?: string;
  estimated_delivery_time?: string;
  actual_delivery_time?: string;
  customer_notes?: string;
  admin_notes?: string;
  delivery_address?: DeliveryAddress;
  user?: CustomerProfile;
  order_items?: any[];
  delivery_assignment?: any;
  payment_transactions?: any[];
  profiles?: CustomerProfile | null;
}

export default function DeliveryOrderDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState<OrderWithProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrderDetails = async () => {
    try {
      setLoading(true);
      console.log('Delivery: Loading order details for ID:', id);

      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          status,
          payment_status,
          payment_method,
          customer_notes,
          admin_notes,
          created_at,
          updated_at,
          user_id,
          delivery_address_id,
          delivery_address:addresses(full_address, label),
          order_items(
            id,
            quantity,
            unit_price,
            customization_details,
            product:products(id, name, image_url)
          ),
          payment_transactions(
            id,
            amount,
            payment_method,
            status,
            proof_of_payment_url,
            created_at
          )
        `)
        .eq('id', id)
        .single();

      if (error) {
        console.error('Delivery: Error loading order:', error);
        throw error;
      }

      // Fetch user profile separately
      let userProfile = null;
      if (data?.user_id) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, phone_number')
          .eq('id', data.user_id)
          .single();
        
        if (profileError) {
          console.error('Delivery: Profile error:', profileError);
        } else {
          userProfile = profileData;
          console.log('Delivery: Profile loaded:', userProfile);
        }
      }

      // Combine order with profile data
      const orderWithProfile: OrderWithProfile = {
        ...data,
        profiles: userProfile,
        delivery_address: data.delivery_address?.[0] || null
      };
      setOrder(orderWithProfile);
    } catch (error) {
      console.error('Error loading order details:', error);
      Alert.alert('Error', 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (newStatus: OrderStatus) => {
    try {
      console.log('Delivery: Updating order status:', id, 'to', newStatus);
      
      const { error } = await supabase
        .from('orders')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) {
        console.error('Delivery: Error updating order status:', error);
        throw error;
      }

      console.log('Delivery: Order status updated successfully');

      // Update local state
      setOrder(prev => prev ? { ...prev, status: newStatus } : null);

      Alert.alert('Success', `Order status updated to ${newStatus}`);
    } catch (error) {
      console.error('Delivery: Error updating order status:', error);
      Alert.alert('Error', 'Failed to update order status');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrderDetails();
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

  useEffect(() => {
    if (id) {
      loadOrderDetails();
    }
  }, [id]);

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading order details..." />;
  }

  if (!order) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Not Found</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
          <Text style={styles.errorTitle}>Order Not Found</Text>
          <Text style={styles.errorMessage}>The order you're looking for doesn't exist.</Text>
        </View>
      </View>
    );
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
        <Text style={styles.headerTitle}>Order #{order.id.slice(0, 8)}</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Order Status */}
        <Card style={styles.section}>
          <View style={styles.statusHeader}>
            <Text style={styles.sectionTitle}>Order Status</Text>
            <Text style={[styles.statusBadge, { color: getStatusColor(order.status) }]}>
              {order.status}
            </Text>
          </View>
          
          <View style={styles.statusActions}>
            {order.status === 'Ready for Pickup' && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => updateOrderStatus('Out for Delivery')}
              >
                <Ionicons name="checkmark-circle-outline" size={16} color={Colors.primary} />
                <Text style={styles.actionButtonText}>Accept Delivery</Text>
              </TouchableOpacity>
            )}
            
            {order.status === 'Out for Delivery' && (
              <TouchableOpacity
                style={[styles.actionButton, styles.completeButton]}
                onPress={() => updateOrderStatus('Delivered')}
              >
                <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                <Text style={styles.completeButtonText}>Complete Delivery</Text>
              </TouchableOpacity>
            )}
          </View>
        </Card>

        {/* Customer Information */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Information</Text>
          <View style={styles.customerInfo}>
            <Text style={styles.customerName}>
              👤 {order.profiles?.full_name || 'Unknown Customer'}
            </Text>
            <Text style={styles.customerPhone}>
              📞 {order.profiles?.phone_number || 'No phone number'}
            </Text>
          </View>
        </Card>

        {/* Delivery Address */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          <Text style={styles.addressText}>
            📍 {order.delivery_address?.full_address || 'No address provided'}
          </Text>
          {order.delivery_address?.label && (
            <Text style={styles.addressLabel}>
              Label: {order.delivery_address.label}
            </Text>
          )}
        </Card>

        {/* Order Items */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Order Items</Text>
          {order.order_items?.map((item: any, index: number) => (
            <View key={item.id} style={styles.orderItem}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>
                  {item.quantity}x {item.product?.name}
                </Text>
                <Text style={styles.itemPrice}>
                  {formatCurrency(item.unit_price * item.quantity)}
                </Text>
              </View>
              {item.customization_details && (
                <Text style={styles.itemCustomization}>
                  Customization: {formatCustomizationDetails(item.customization_details)}
                </Text>
              )}
            </View>
          ))}
          <View style={styles.totalSection}>
            <Text style={styles.totalLabel}>Total Amount:</Text>
            <Text style={styles.totalAmount}>{formatCurrency(order.total_amount)}</Text>
          </View>
        </Card>

        {/* Payment Information */}
        <Card style={styles.section}>
          <View style={styles.paymentHeader}>
            <Text style={styles.sectionTitle}>Payment Information</Text>
            <Text style={[styles.paymentStatus, { color: getPaymentStatusColor(order.payment_status) }]}>
              {order.payment_status}
            </Text>
          </View>
          <Text style={styles.paymentMethod}>
            💳 Payment Method: {order.payment_method || 'Not specified'}
          </Text>
          <Text style={styles.paymentAmount}>
            💰 Amount: {formatCurrency(order.total_amount)}
          </Text>
        </Card>

        {/* Order Timeline */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Order Timeline</Text>
          <View style={styles.timelineItem}>
            <Ionicons name="time-outline" size={16} color={Colors.primary} />
            <Text style={styles.timelineText}>Order Placed</Text>
            <Text style={styles.timelineDate}>{formatDate(order.created_at)}</Text>
          </View>
          {order.updated_at && order.updated_at !== order.created_at && (
            <View style={styles.timelineItem}>
              <Ionicons name="refresh-outline" size={16} color={Colors.warning} />
              <Text style={styles.timelineText}>Last Updated</Text>
              <Text style={styles.timelineDate}>{formatDate(order.updated_at)}</Text>
            </View>
          )}
        </Card>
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
  section: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.medium,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  statusBadge: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
  },
  statusActions: {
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
    gap: Layout.spacing.small,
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
  customerInfo: {
    gap: Layout.spacing.small,
  },
  customerName: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontWeight: '500',
  },
  customerPhone: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  addressText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    marginBottom: Layout.spacing.small,
  },
  addressLabel: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  orderItem: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingVertical: Layout.spacing.small,
  },
  itemInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.xs,
  },
  itemName: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontWeight: '500',
  },
  itemPrice: {
    fontSize: Layout.fontSize.medium,
    color: Colors.primary,
    fontWeight: '600',
  },
  itemCustomization: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Layout.spacing.medium,
    paddingTop: Layout.spacing.medium,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  totalLabel: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontWeight: '500',
  },
  totalAmount: {
    fontSize: Layout.fontSize.large,
    color: Colors.primary,
    fontWeight: '700',
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.medium,
  },
  paymentStatus: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
  },
  paymentMethod: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  paymentAmount: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
    gap: Layout.spacing.small,
  },
  timelineText: {
    fontSize: Layout.fontSize.small,
    color: Colors.text,
    flex: 1,
  },
  timelineDate: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
  },
  errorTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
  },
  errorMessage: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});