import React, { useState } from 'react';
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
import { useOrders } from '../../../hooks/useOrders';
import { useNotifications } from '../../../hooks/useNotifications';
import Card from '../../../components/common/Card';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../../constants';
import { formatCurrency, formatDate } from '../../../lib/utils';
import { Order, OrderStatus } from '../../../lib/types';

export default function OrdersScreen() {
  const { orders, loading, error, cancelOrder, refresh } = useOrders();
  const { createNotification } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'active' | 'completed'>('all');

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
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

  const getStatusText = (status: OrderStatus) => {
    switch (status) {
      case 'Pending':
        return 'Pending';
      case 'Preparing':
        return 'Preparing';
      case 'Ready for Pickup':
        return 'Ready for Pickup';
      case 'Out for Delivery':
        return 'Out for Delivery';
      case 'Delivered':
        return 'Delivered';
      case 'Cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  };

  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case 'Pending':
        return 'time-outline';
      case 'Preparing':
        return 'restaurant-outline';
      case 'Ready for Pickup':
        return 'checkmark-done-outline';
      case 'Out for Delivery':
        return 'bicycle-outline';
      case 'Delivered':
        return 'checkmark-circle';
      case 'Cancelled':
        return 'close-circle-outline';
      default:
        return 'help-outline';
    }
  };

  const handleCancelOrder = async (order: Order) => {
    Alert.alert(
      'Cancel Order',
      `Are you sure you want to cancel order #${order.id.slice(0, 8)}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelOrder(order.id);
              
              // Create notification
              await createNotification(
                'Order Cancelled',
                `Your order #${order.id.slice(0, 8)} has been cancelled.`,
                'order_update',
                order.id
              );

              Alert.alert('Success', 'Order has been cancelled.');
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel order. Please try again.');
            }
          }
        }
      ]
    );
  };

  const filteredOrders = orders.filter(order => {
    switch (selectedFilter) {
      case 'pending':
        return order.status === 'Pending';
      case 'active':
        return ['Preparing', 'Ready for Pickup', 'Out for Delivery'].includes(order.status);
      case 'completed':
        return ['Delivered', 'Cancelled'].includes(order.status);
      default:
        return true;
    }
  });

  const renderOrderItem = (order: Order) => (
    <Card key={order.id} style={styles.orderCard}>
    <TouchableOpacity
        onPress={() => router.push(`/orders/${order.id}`)}
        style={styles.orderHeader}
      >
            <View style={styles.orderInfo}>
          <Text style={styles.orderId}>#{order.id.slice(0, 8)}</Text>
          <Text style={styles.orderDate}>{formatDate(order.created_at)}</Text>
            </View>
        <View style={styles.orderStatus}>
              <Ionicons 
            name={getStatusIcon(order.status) as any} 
                size={20} 
            color={getStatusColor(order.status)} 
              />
          <Text style={[styles.statusText, { color: getStatusColor(order.status) }]}>
            {getStatusText(order.status)}
              </Text>
            </View>
      </TouchableOpacity>

          <View style={styles.orderDetails}>
        <View style={styles.orderItems}>
          {order.order_items?.slice(0, 2).map((item, index) => (
            <Text key={index} style={styles.orderItem}>
              {item.quantity}x {item.product?.name}
              </Text>
          ))}
          {order.order_items && order.order_items.length > 2 && (
            <Text style={styles.moreItems}>
              +{order.order_items.length - 2} more items
                </Text>
            )}
          </View>

          <View style={styles.orderFooter}>
          <Text style={styles.orderTotal}>{formatCurrency(order.total_amount)}</Text>
          
          {order.status === 'Pending' && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => handleCancelOrder(order)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
            </View>
          </View>
        </Card>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading orders..." />;
  }

  return (
    <View style={styles.container}>
      {/* Back Button */}
      <View style={styles.backButtonContainer}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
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
              style={[styles.filterTab, selectedFilter === 'pending' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('pending')}
            >
              <Text style={[styles.filterText, selectedFilter === 'pending' && styles.activeFilterText]}>
                Pending ({orders.filter(o => o.status === 'Pending').length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'active' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('active')}
            >
              <Text style={[styles.filterText, selectedFilter === 'active' && styles.activeFilterText]}>
                Active ({orders.filter(o => ['Preparing', 'Ready for Pickup', 'Out for Delivery'].includes(o.status)).length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterTab, selectedFilter === 'completed' && styles.activeFilterTab]}
              onPress={() => setSelectedFilter('completed')}
            >
              <Text style={[styles.filterText, selectedFilter === 'completed' && styles.activeFilterText]}>
                Completed ({orders.filter(o => ['Delivered', 'Cancelled'].includes(o.status)).length})
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No orders found</Text>
            <Text style={styles.emptyMessage}>
              {selectedFilter === 'all' 
                ? "You haven't placed any orders yet."
                : `No ${selectedFilter} orders found.`
              }
            </Text>
            {selectedFilter === 'all' && (
              <TouchableOpacity
                style={styles.browseButton}
                onPress={() => router.push('/menu')}
              >
                <Text style={styles.browseButtonText}>Browse Menu</Text>
                </TouchableOpacity>
            )}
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
  backButtonContainer: {
    position: 'absolute',
    top: Layout.screenPadding + 10,
    left: Layout.screenPadding,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  content: {
    flex: 1,
    paddingTop: Layout.screenPadding + 60,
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
  orderDate: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  orderStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
    marginLeft: Layout.spacing.xs,
  },
  orderDetails: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Layout.spacing.small,
  },
  orderItems: {
    marginBottom: Layout.spacing.small,
  },
  orderItem: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  moreItems: {
    fontSize: Layout.fontSize.small,
    color: Colors.primary,
    fontStyle: 'italic',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderTotal: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
  },
  cancelButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.error + '20',
    borderRadius: Layout.borderRadius.small,
  },
  cancelButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.error,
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
    marginBottom: Layout.spacing.large,
  },
  browseButton: {
    paddingHorizontal: Layout.spacing.large,
    paddingVertical: Layout.spacing.medium,
    backgroundColor: Colors.primary,
    borderRadius: Layout.borderRadius.medium,
  },
  browseButtonText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.white,
    fontWeight: '600',
  },
}); 