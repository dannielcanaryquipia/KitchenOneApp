import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useInventoryManagement } from '../../hooks/useInventoryManagement';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';
import { Colors, Layout, Fonts } from '../../constants';
import { formatCurrency, formatDate } from '../../lib/utils';

export default function InventoryManagementScreen() {
  const { profile } = useAuth();
  const {
    inventory,
    transactions,
    lowStockProducts,
    loading,
    error,
    updateStock,
    addStock,
    removeStock,
    createProductStock,
    getStockHistory,
    refresh
  } = useInventoryManagement();
  const [refreshing, setRefreshing] = React.useState(false);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'low_stock' | 'out_of_stock'>('all');
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [adjustQuantity, setAdjustQuantity] = useState('');
  const [addQuantity, setAddQuantity] = useState('');
  const [reason, setReason] = useState('');

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const filteredInventory = inventory.filter(item => {
    switch (selectedFilter) {
      case 'low_stock':
        return item.quantity < 10;
      case 'out_of_stock':
        return item.quantity === 0;
      default:
        return true;
    }
  });

  const handleAdjustStock = (product: any) => {
    setSelectedProduct(product);
    setAdjustQuantity(product.quantity.toString());
    setReason('');
    setShowAdjustModal(true);
  };

  const handleAddStock = (product: any) => {
    setSelectedProduct(product);
    setAddQuantity('');
    setReason('');
    setShowAddModal(true);
  };

  const handleConfirmAdjustment = async () => {
    if (!selectedProduct || !adjustQuantity || !reason.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const newQuantity = parseInt(adjustQuantity);
    if (isNaN(newQuantity) || newQuantity < 0) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    const success = await updateStock(selectedProduct.product_id, newQuantity, reason.trim(), profile?.id || '');
    if (success) {
      Alert.alert('Success', 'Stock updated successfully');
      setShowAdjustModal(false);
      setSelectedProduct(null);
      setAdjustQuantity('');
      setReason('');
    } else {
      Alert.alert('Error', 'Failed to update stock');
    }
  };

  const handleConfirmAdd = async () => {
    if (!selectedProduct || !addQuantity || !reason.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const quantity = parseInt(addQuantity);
    if (isNaN(quantity) || quantity <= 0) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    const success = await addStock(selectedProduct.product_id, quantity, reason.trim(), profile?.id || '');
    if (success) {
      Alert.alert('Success', 'Stock added successfully');
      setShowAddModal(false);
      setSelectedProduct(null);
      setAddQuantity('');
      setReason('');
    } else {
      Alert.alert('Error', 'Failed to add stock');
    }
  };

  const handleRemoveStock = async (product: any) => {
    Alert.alert(
      'Remove Stock',
      `How much stock do you want to remove from "${product.product?.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            // For now, we'll use a simple prompt
            // In a real app, you'd want a proper input modal
            const quantity = Math.min(1, product.quantity);
            if (quantity > 0) {
              removeStock(product.product_id, quantity, 'Manual removal', profile?.id || '');
            }
          }
        }
      ]
    );
  };

  const getStockStatusColor = (quantity: number) => {
    if (quantity === 0) return Colors.error;
    if (quantity < 10) return Colors.warning;
    return Colors.success;
  };

  const getStockStatusText = (quantity: number) => {
    if (quantity === 0) return 'Out of Stock';
    if (quantity < 10) return 'Low Stock';
    return 'In Stock';
  };

  const renderInventoryItem = (item: any) => (
    <Card key={item.id} style={styles.inventoryCard}>
      <View style={styles.inventoryHeader}>
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>
            {item.product?.name || 'Unknown Product'}
          </Text>
          <Text style={styles.productDescription} numberOfLines={1}>
            {item.product?.description || 'No description'}
          </Text>
          <Text style={styles.lastUpdated}>
            Last updated: {formatDate(item.last_updated_at)}
          </Text>
        </View>
        <View style={styles.stockInfo}>
          <View style={styles.stockQuantity}>
            <Text style={styles.quantityText}>{item.quantity}</Text>
            <Text style={styles.quantityLabel}>units</Text>
          </View>
          <View style={[
            styles.stockStatus,
            { backgroundColor: getStockStatusColor(item.quantity) + '20' }
          ]}>
            <Text style={[
              styles.statusText,
              { color: getStockStatusColor(item.quantity) }
            ]}>
              {getStockStatusText(item.quantity)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.inventoryActions}>
        <Button
          title="Adjust"
          onPress={() => handleAdjustStock(item)}
          size="small"
          variant="ghost"
          style={styles.actionButton}
        />
        <Button
          title="Add"
          onPress={() => handleAddStock(item)}
          size="small"
          style={styles.actionButton}
        />
        {item.quantity > 0 && (
          <Button
            title="Remove"
            onPress={() => handleRemoveStock(item)}
            size="small"
            variant="ghost"
            style={{ ...styles.actionButton, ...styles.removeButton }}
          />
        )}
      </View>
    </Card>
  );

  const renderTransactionItem = (transaction: any) => (
    <Card key={transaction.id} style={styles.transactionCard}>
      <View style={styles.transactionHeader}>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionProduct}>
            {transaction.product?.name || 'Unknown Product'}
          </Text>
          <Text style={styles.transactionType}>
            {transaction.transaction_type} - {transaction.quantity} units
          </Text>
          <Text style={styles.transactionReason}>
            {transaction.reason || 'No reason provided'}
          </Text>
        </View>
        <View style={styles.transactionMeta}>
          <Text style={styles.transactionDate}>
            {formatDate(transaction.created_at)}
          </Text>
          <Text style={styles.transactionUser}>
            by {transaction.performed_by_user?.full_name || 'Unknown User'}
          </Text>
        </View>
      </View>
    </Card>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading inventory..." />;
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
        <Text style={styles.errorTitle}>Error Loading Inventory</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refresh}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Inventory Management</Text>
        <Text style={styles.headerSubtitle}>
          {inventory.length} products • {lowStockProducts.length} low stock
        </Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'all', label: 'All', count: inventory.length },
            { key: 'low_stock', label: 'Low Stock', count: inventory.filter(i => i.quantity < 10).length },
            { key: 'out_of_stock', label: 'Out of Stock', count: inventory.filter(i => i.quantity === 0).length },
          ].map(filter => (
            <TouchableOpacity
              key={filter.key}
              style={[
                styles.filterTab,
                selectedFilter === filter.key && styles.activeFilterTab
              ]}
              onPress={() => setSelectedFilter(filter.key as any)}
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
        {/* Inventory Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Inventory ({filteredInventory.length})</Text>
          {filteredInventory.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cube-outline" size={48} color={Colors.textSecondary} />
              <Text style={styles.emptyText}>No inventory items found</Text>
            </View>
          ) : (
            filteredInventory.map(renderInventoryItem)
          )}
        </View>

        {/* Recent Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Transactions ({transactions.length})</Text>
          {transactions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={48} color={Colors.textSecondary} />
              <Text style={styles.emptyText}>No transactions found</Text>
            </View>
          ) : (
            transactions.slice(0, 10).map(renderTransactionItem)
          )}
        </View>
      </ScrollView>

      {/* Adjust Stock Modal */}
      <Modal
        visible={showAdjustModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAdjustModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Adjust Stock</Text>
            <Text style={styles.modalSubtitle}>
              {selectedProduct?.product?.name}
            </Text>
            
            <Text style={styles.inputLabel}>New Quantity:</Text>
            <TextInput
              style={styles.modalInput}
              value={adjustQuantity}
              onChangeText={setAdjustQuantity}
              placeholder="Enter quantity"
              keyboardType="numeric"
              placeholderTextColor={Colors.textSecondary}
            />
            
            <Text style={styles.inputLabel}>Reason:</Text>
            <TextInput
              style={styles.modalInput}
              value={reason}
              onChangeText={setReason}
              placeholder="Enter reason for adjustment"
              placeholderTextColor={Colors.textSecondary}
            />
            
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setShowAdjustModal(false)}
                variant="ghost"
                style={styles.modalButton}
              />
              <Button
                title="Update"
                onPress={handleConfirmAdjustment}
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Stock Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Stock</Text>
            <Text style={styles.modalSubtitle}>
              {selectedProduct?.product?.name}
            </Text>
            
            <Text style={styles.inputLabel}>Quantity to Add:</Text>
            <TextInput
              style={styles.modalInput}
              value={addQuantity}
              onChangeText={setAddQuantity}
              placeholder="Enter quantity"
              keyboardType="numeric"
              placeholderTextColor={Colors.textSecondary}
            />
            
            <Text style={styles.inputLabel}>Reason:</Text>
            <TextInput
              style={styles.modalInput}
              value={reason}
              onChangeText={setReason}
              placeholder="Enter reason for adding stock"
              placeholderTextColor={Colors.textSecondary}
            />
            
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setShowAddModal(false)}
                variant="ghost"
                style={styles.modalButton}
              />
              <Button
                title="Add"
                onPress={handleConfirmAdd}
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
  inventoryCard: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  inventoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Layout.spacing.medium,
  },
  productInfo: {
    flex: 1,
    marginRight: Layout.spacing.medium,
  },
  productName: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  productDescription: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  lastUpdated: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
  },
  stockInfo: {
    alignItems: 'flex-end',
  },
  stockQuantity: {
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  quantityText: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '700',
    color: Colors.text,
  },
  quantityLabel: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textSecondary,
  },
  stockStatus: {
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
  },
  statusText: {
    fontSize: Layout.fontSize.xs,
    fontWeight: '600',
  },
  inventoryActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: Layout.spacing.xs,
  },
  removeButton: {
    backgroundColor: Colors.error + '20',
  },
  transactionCard: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.small,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  transactionInfo: {
    flex: 1,
    marginRight: Layout.spacing.medium,
  },
  transactionProduct: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  transactionType: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  transactionReason: {
    fontSize: Layout.fontSize.small,
    color: Colors.textTertiary,
  },
  transactionMeta: {
    alignItems: 'flex-end',
  },
  transactionDate: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
    marginBottom: Layout.spacing.xs,
  },
  transactionUser: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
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
  inputLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.small,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.medium,
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    marginHorizontal: Layout.spacing.small,
  },
});
