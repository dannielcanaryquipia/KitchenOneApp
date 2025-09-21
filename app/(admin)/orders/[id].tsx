import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../../lib/supabase';
import Card from '../../../components/common/Card';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../../constants';
import { formatCurrency, formatDate, formatCustomizationDetails } from '../../../lib/utils';
import { Order, OrderStatus } from '../../../lib/types';

export default function AdminOrderDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrderDetails = async () => {
    try {
      setLoading(true);
      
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

      if (error) throw error;

      // Fetch user profile separately
      let userProfile = null;
      if (data?.user_id) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name, phone_number')
          .eq('id', data.user_id)
          .single();
        
        if (profileError) {
          console.error('Admin Order Details: Profile error:', profileError);
        } else {
          userProfile = profileData;
          console.log('Admin Order Details: Profile loaded:', userProfile);
        }
      }

      // Combine order with profile data
      const orderWithProfile = {
        ...data,
        profiles: userProfile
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
      console.log('Admin Order Details: Updating order status:', id, 'to', newStatus);
      
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      console.log('Admin Order Details: Order status updated successfully');

      setOrder((prev: any) => prev ? { ...prev, status: newStatus } : null);
      Alert.alert('Success', `Order status updated to ${newStatus}`);
    } catch (error) {
      console.error('Admin Order Details: Error updating order status:', error);
      Alert.alert('Error', 'Failed to update order status');
    }
  };

  const verifyPayment = async () => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ payment_status: 'Verified' })
        .eq('id', id);

      if (error) throw error;

      setOrder((prev: any) => prev ? { ...prev, payment_status: 'Verified' } : null);
      Alert.alert('Success', 'Payment verified successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to verify payment');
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

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading order details..." />;
  }

  if (!order) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Order not found</Text>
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
            {order.status === 'Pending' && (
                              <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => updateOrderStatus('Preparing')}
                >
                  <Text style={styles.actionButtonText}>Confirm Order</Text>
                </TouchableOpacity>
              )}
              
              {order.status === 'Preparing' && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => updateOrderStatus('Preparing')}
              >
                <Text style={styles.actionButtonText}>Start Preparing</Text>
              </TouchableOpacity>
            )}
            
            {order.status === 'Preparing' && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => updateOrderStatus('Ready for Pickup')}
              >
                <Text style={styles.actionButtonText}>Mark Ready</Text>
              </TouchableOpacity>
            )}
            
            {order.status === 'Ready for Pickup' && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => updateOrderStatus('Out for Delivery')}
              >
                <Text style={styles.actionButtonText}>Assign to Delivery</Text>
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
            <Text style={styles.customerEmail}>
              📧 {order.profiles?.email || 'No email'}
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
          
          <View style={styles.paymentInfo}>
            <Text style={styles.paymentMethod}>
              💳 Payment Method: {order.payment_method}
            </Text>
            <Text style={styles.paymentAmount}>
              💰 Amount: {formatCurrency(order.total_amount)}
            </Text>
          </View>
          
          {order.payment_status === 'Pending' && (
            <TouchableOpacity
              style={[styles.actionButton, styles.verifyButton]}
              onPress={verifyPayment}
            >
              <Text style={styles.verifyButtonText}>Verify Payment</Text>
            </TouchableOpacity>
          )}
        </Card>

        {/* Order Notes */}
        {(order.customer_notes || order.admin_notes) && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Order Notes</Text>
            {order.customer_notes && (
              <View style={styles.noteSection}>
                <Text style={styles.noteLabel}>Customer Notes:</Text>
                <Text style={styles.noteText}>{order.customer_notes}</Text>
              </View>
            )}
            {order.admin_notes && (
              <View style={styles.noteSection}>
                <Text style={styles.noteLabel}>Admin Notes:</Text>
                <Text style={styles.noteText}>{order.admin_notes}</Text>
              </View>
            )}
          </Card>
        )}

        {/* Order Timeline */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Order Timeline</Text>
          <View style={styles.timeline}>
            <View style={styles.timelineItem}>
              <View style={styles.timelineDot} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Order Placed</Text>
                <Text style={styles.timelineDate}>{formatDate(order.created_at)}</Text>
              </View>
            </View>
            <View style={styles.timelineItem}>
              <View style={styles.timelineDot} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Last Updated</Text>
                <Text style={styles.timelineDate}>{formatDate(order.updated_at)}</Text>
              </View>
            </View>
          </View>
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
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.small,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.medium,
  },
  statusBadge: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
  },
  statusActions: {
    flexDirection: 'row',
    gap: Layout.spacing.small,
  },
  actionButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.primary + '20',
    borderRadius: Layout.borderRadius.small,
  },
  actionButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.primary,
    fontWeight: '600',
  },
  verifyButton: {
    backgroundColor: Colors.success + '20',
  },
  verifyButtonText: {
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
  customerEmail: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  addressText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    lineHeight: 20,
  },
  addressLabel: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.xs,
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
    marginTop: Layout.spacing.xs,
  },
  totalSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Layout.spacing.medium,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: Layout.spacing.small,
  },
  totalLabel: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  totalAmount: {
    fontSize: Layout.fontSize.large,
    fontWeight: '700',
    color: Colors.primary,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  paymentStatus: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
  },
  paymentInfo: {
    gap: Layout.spacing.small,
    marginBottom: Layout.spacing.medium,
  },
  paymentMethod: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
  },
  paymentAmount: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
  },
  noteSection: {
    marginBottom: Layout.spacing.medium,
  },
  noteLabel: {
    fontSize: Layout.fontSize.small,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  noteText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    lineHeight: 20,
  },
  timeline: {
    gap: Layout.spacing.medium,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    marginRight: Layout.spacing.medium,
    marginTop: 6,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: 2,
  },
  timelineDate: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  errorText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.error,
    textAlign: 'center',
    marginTop: Layout.screenPadding,
  },
});