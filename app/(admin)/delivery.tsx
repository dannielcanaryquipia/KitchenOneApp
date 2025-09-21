import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useDeliveryManagement } from '../../hooks/useDeliveryManagement';
import { useAdminOrders } from '../../hooks/useAdminOrders';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';
import { Colors, Layout, Fonts } from '../../constants';
import { formatCurrency, formatDate } from '../../lib/utils';
import { DeliveryAssignment, Order, DeliveryStatus, Rider } from '../../lib/types';

type FilterOption = 'all' | 'assigned' | 'in_progress' | 'delivered';

interface User {
  id: string;
  email: string;
  full_name: string;
  // Add other user properties as needed
}

interface Address {
  full_address: string;
  // Add other address properties as needed
}

// Using imported Rider type from lib/types.ts

export default function DeliveryManagementScreen() {
  const { profile } = useAuth();
  const {
    deliveryAssignments,
    riders,
    availableRiders,
    loading,
    error,
    assignDelivery,
    updateDeliveryStatus,
    createRider,
    updateRiderAvailability,
    refresh
  } = useDeliveryManagement();
  const { orders } = useAdminOrders();
  const [refreshing, setRefreshing] = React.useState<boolean>(false);
  const [selectedFilter, setSelectedFilter] = useState<FilterOption>('all');
  const [showAssignModal, setShowAssignModal] = useState<boolean>(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const filteredAssignments = deliveryAssignments.filter((assignment: DeliveryAssignment) => {
    switch (selectedFilter) {
      case 'assigned':
        return assignment.status === 'Assigned';
      case 'in_progress':
        return assignment.status === 'Picked Up' || assignment.status === 'In Transit';
      case 'delivered':
        return assignment.status === 'Delivered';
      default:
        return true;
    }
  });

  const pendingOrders = orders.filter((order: Order) => 
    order.status === 'Ready for Pickup' && !deliveryAssignments.some((da: DeliveryAssignment) => da.order_id === order.id)
  );

  const handleAssignDelivery = (order: Order) => {
    setSelectedOrder(order);
    setShowAssignModal(true);
  };

  const handleConfirmAssignment = async (riderId: string) => {
    if (!selectedOrder) return;

    const success = await assignDelivery(selectedOrder.id, riderId);
    if (success) {
      Alert.alert('Success', 'Delivery assigned successfully');
      setShowAssignModal(false);
      setSelectedOrder(null);
    } else {
      Alert.alert('Error', 'Failed to assign delivery');
    }
  };

  const handleUpdateStatus = async (assignmentId: string, newStatus: DeliveryAssignment['status']) => {
    const success = await updateDeliveryStatus(assignmentId, newStatus);
    if (success) {
      Alert.alert('Success', 'Delivery status updated successfully');
    } else {
      Alert.alert('Error', 'Failed to update delivery status');
    }
  };

  const handleToggleRiderAvailability = async (riderId: string, currentStatus: boolean) => {
    const success = await updateRiderAvailability(riderId, !currentStatus);
    if (success) {
      Alert.alert('Success', 'Rider availability updated successfully');
    } else {
      Alert.alert('Error', 'Failed to update rider availability');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Assigned':
        return Colors.warning;
      case 'Picked Up':
        return Colors.info;
      case 'In Transit':
        return Colors.primary;
      case 'Delivered':
        return Colors.success;
      case 'Failed':
        return Colors.error;
      default:
        return Colors.textSecondary;
    }
  };

  const renderAssignmentCard = (assignment: DeliveryAssignment) => (
    <Card key={assignment.id} style={styles.assignmentCard}>
      <View style={styles.assignmentHeader}>
        <View style={styles.assignmentInfo}>
          <Text style={styles.orderId}>#{assignment.order?.id?.slice(0, 8)}</Text>
          <Text style={styles.customerName}>
            {assignment.order?.user?.full_name || 'Unknown Customer'}
          </Text>
          <Text style={styles.orderAmount}>
            {formatCurrency(assignment.order?.total_amount || 0)}
          </Text>
        </View>
        <View style={styles.statusContainer}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(assignment.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(assignment.status) }]}>
              {assignment.status}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.assignmentDetails}>
        <Text style={styles.deliveryAddress}>
          📍 {assignment.order?.delivery_address?.full_address || 'No address'}
        </Text>
        {assignment.rider && (
          <Text style={styles.riderInfo}>
            🚚 {assignment.rider.user?.full_name || 'Unknown Rider'}
            {assignment.rider.vehicle_number && ` (${assignment.rider.vehicle_number})`}
          </Text>
        )}
        <Text style={styles.assignedDate}>
          Assigned: {formatDate(assignment.assigned_at)}
        </Text>
      </View>

      <View style={styles.assignmentActions}>
        {assignment.status === 'Assigned' && (
          <Button
            title="Mark Picked Up"
            onPress={() => handleUpdateStatus(assignment.id, 'Picked Up')}
            size="small"
            style={styles.actionButton}
          />
        )}
        {assignment.status === 'Picked Up' && (
          <Button
            title="Mark In Transit"
            onPress={() => handleUpdateStatus(assignment.id, 'In Transit')}
            size="small"
            style={styles.actionButton}
          />
        )}
        {assignment.status === 'In Transit' && (
          <Button
            title="Mark Delivered"
            onPress={() => handleUpdateStatus(assignment.id, 'Delivered')}
            size="small"
            style={styles.actionButton}
          />
        )}
      </View>
    </Card>
  );

  const renderPendingOrderCard = (order: Order) => (
    <Card key={order.id} style={styles.pendingOrderCard}>
      <View style={styles.pendingOrderHeader}>
        <View style={styles.pendingOrderInfo}>
          <Text style={styles.orderId}>#{order.id.slice(0, 8)}</Text>
          <Text style={styles.customerName}>
            {order.user?.full_name || 'Unknown Customer'}
          </Text>
          <Text style={styles.orderAmount}>
            {formatCurrency(order.total_amount)}
          </Text>
        </View>
        <Button
          title="Assign Delivery"
          onPress={() => handleAssignDelivery(order)}
          size="small"
          style={styles.assignButton}
        />
      </View>
      <Text style={styles.deliveryAddress}>
        📍 {order.delivery_address?.full_address || 'No address'}
      </Text>
    </Card>
  );

  const renderRiderCard = (rider: Rider) => (
    <Card key={rider.id} style={styles.riderCard}>
      <View style={styles.riderHeader}>
        <View style={styles.riderInfo}>
          <Text style={styles.riderName}>
            {rider.user?.full_name || 'Unknown Rider'}
          </Text>
          <Text style={styles.riderVehicle}>
            {rider.vehicle_number || 'No vehicle number'}
          </Text>
        </View>
        <View style={styles.riderStatus}>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: rider.is_available ? Colors.success : Colors.error }
          ]} />
          <Text style={styles.statusText}>
            {rider.is_available ? 'Available' : 'Busy'}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.toggleButton}
        onPress={() => handleToggleRiderAvailability(rider.id, rider.is_available)}
      >
        <Text style={styles.toggleButtonText}>
          {rider.is_available ? 'Mark Busy' : 'Mark Available'}
        </Text>
      </TouchableOpacity>
    </Card>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading delivery data..." />;
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
        <Text style={styles.errorTitle}>Error Loading Data</Text>
        <Text style={styles.errorText}>{error as string}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => refresh()}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Delivery Management</Text>
        <Text style={styles.headerSubtitle}>
          {deliveryAssignments.length} assignments • {availableRiders.length} available riders
        </Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'all', label: 'All', count: deliveryAssignments.length },
            { key: 'assigned', label: 'Assigned', count: deliveryAssignments.filter(a => a.status === 'Assigned').length },
            { key: 'in_progress', label: 'In Progress', count: deliveryAssignments.filter(a => a.status === 'Picked Up' || a.status === 'In Transit').length },
            { key: 'delivered', label: 'Delivered', count: deliveryAssignments.filter(a => a.status === 'Delivered').length },
          ].map(filter => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterTab,
                selectedFilter === filter.key && styles.activeFilterTab
              ]}
              onPress={() => setSelectedFilter(filter.key as FilterOption)}
            >
              <Text style={[
                styles.filterText,
                selectedFilter === filter.key && styles.activeFilterText
              ]}>
                {filter.label} ({filter.count})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Pending Orders */}
        {pendingOrders.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Pending Assignments ({pendingOrders.length})</Text>
            {pendingOrders.map(renderPendingOrderCard)}
          </View>
        )}

        {/* Delivery Assignments */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Assignments ({filteredAssignments.length})</Text>
          {filteredAssignments.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="bicycle-outline" size={48} color={Colors.textSecondary} />
              <Text style={styles.emptyText}>No assignments found</Text>
            </View>
          ) : (
            filteredAssignments.map(renderAssignmentCard)
          )}
        </View>

        {/* Riders */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Riders ({riders.length})</Text>
          {riders.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={48} color={Colors.textSecondary} />
              <Text style={styles.emptyText}>No riders registered</Text>
            </View>
          ) : (
            riders.map(renderRiderCard)
          )}
        </View>
      </ScrollView>

      {/* Assignment Modal */}
      <Modal
        visible={showAssignModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAssignModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Assign Delivery</Text>
            <Text style={styles.modalSubtitle}>
              Order #{selectedOrder?.id?.slice(0, 8)} - {selectedOrder?.user?.full_name}
            </Text>
            
            <Text style={styles.availableRidersTitle}>Available Riders:</Text>
            {availableRiders.length === 0 ? (
              <Text style={styles.noRidersText}>No available riders</Text>
            ) : (
              availableRiders.map(rider => (
                <TouchableOpacity
                  key={rider.id}
                  style={styles.riderOption}
                  onPress={() => handleConfirmAssignment(rider.id)}
                >
                  <Text style={styles.riderOptionName}>
                    {rider.user?.full_name || 'Unknown Rider'}
                  </Text>
                  <Text style={styles.riderOptionVehicle}>
                    {rider.vehicle_number || 'No vehicle number'}
                  </Text>
                </TouchableOpacity>
              ))
            )}
            
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setShowAssignModal(false)}
                variant="ghost"
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    paddingBottom: Layout.spacing.medium,
    backgroundColor: Colors.surface,
  },
  headerTitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
  },
  headerSubtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.xs,
  },
  filterContainer: {
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Layout.spacing.medium,
    backgroundColor: Colors.surface,
  },
  filterTab: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    marginRight: Layout.spacing.small,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.background,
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
  content: {
    flex: 1,
  },
  section: {
    marginBottom: Layout.spacing.large,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
    paddingHorizontal: Layout.screenPadding,
  },
  assignmentCard: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  assignmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Layout.spacing.small,
  },
  assignmentInfo: {
    flex: 1,
  },
  orderId: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  customerName: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  orderAmount: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
  },
  statusText: {
    fontSize: Layout.fontSize.xs,
    fontWeight: '600',
  },
  assignmentDetails: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Layout.spacing.small,
    marginBottom: Layout.spacing.small,
  },
  deliveryAddress: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  riderInfo: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  assignedDate: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
  },
  assignmentActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    marginLeft: Layout.spacing.small,
  },
  pendingOrderCard: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  pendingOrderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Layout.spacing.small,
  },
  pendingOrderInfo: {
    flex: 1,
  },
  assignButton: {
    marginLeft: Layout.spacing.medium,
  },
  riderCard: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  riderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  riderName: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  riderVehicle: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  riderStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Layout.spacing.xs,
  },
  toggleButton: {
    backgroundColor: Colors.primary + '20',
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    borderRadius: Layout.borderRadius.small,
    alignSelf: 'flex-start',
  },
  toggleButtonText: {
    color: Colors.primary,
    fontSize: Layout.fontSize.small,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: Layout.spacing.large,
  },
  emptyText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.small,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.screenPadding,
  },
  errorTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
  },
  errorText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Layout.spacing.large,
  },
  retryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Layout.spacing.large,
    paddingVertical: Layout.spacing.medium,
    borderRadius: Layout.borderRadius.medium,
  },
  retryButtonText: {
    color: Colors.white,
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
    padding: Layout.spacing.large,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.small,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.large,
    textAlign: 'center',
  },
  availableRidersTitle: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  noRidersText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Layout.spacing.large,
  },
  riderOption: {
    backgroundColor: Colors.background,
    padding: Layout.spacing.medium,
    borderRadius: Layout.borderRadius.medium,
    marginBottom: Layout.spacing.small,
  },
  riderOptionName: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  riderOptionVehicle: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  modalActions: {
    marginTop: Layout.spacing.large,
  },
  modalButton: {
    width: '100%',
  },
});
