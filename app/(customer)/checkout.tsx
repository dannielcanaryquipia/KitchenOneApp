import React, { useState } from 'react';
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
import { router } from 'expo-router';
import { useCart } from '../../hooks/useCart';
import { useOrders } from '../../hooks/useOrders';
import { useAddresses } from '../../hooks/useAddresses';
import { useNotifications } from '../../hooks/useNotifications';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AddressSelector from '../../components/common/AddressSelector';
import { Colors, Layout, Fonts } from '../../constants';
import { formatCurrency } from '../../lib/utils';
import { OrderForm } from '../../lib/types';

export default function CheckoutScreen() {
  const { items, getTotal, clearCart } = useCart();
  const { createOrder, loading: orderLoading } = useOrders();
  const { addresses, loading: addressesLoading, getDefaultAddress } = useAddresses();
  const { createNotification } = useNotifications();
  const { user } = useAuth();
  
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'COP' | 'Online'>('COD');
  const [customerNotes, setCustomerNotes] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Auto-select default address when addresses are loaded
  React.useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddress = getDefaultAddress();
      if (defaultAddress) {
        console.log('Auto-selecting default address:', defaultAddress.id);
        setSelectedAddressId(defaultAddress.id);
      } else if (addresses.length > 0) {
        // If no default address, select the first one
        console.log('Auto-selecting first address:', addresses[0].id);
        setSelectedAddressId(addresses[0].id);
      }
    }
  }, [addresses, selectedAddressId, getDefaultAddress]);

  // Debug logging
  React.useEffect(() => {
    console.log('Checkout state:', {
      addressesCount: addresses.length,
      selectedAddressId,
      orderLoading,
      buttonDisabled: orderLoading || !selectedAddressId
    });
  }, [addresses.length, selectedAddressId, orderLoading]);

  const onRefresh = async () => {
    setRefreshing(true);
    // Refresh data here if needed
    setRefreshing(false);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      Alert.alert('Error', 'Please select a delivery address');
      return;
    }

    if (items.length === 0) {
      Alert.alert('Error', 'Your cart is empty');
        return;
      }

    try {
      console.log('Checkout: Starting order creation...');
      console.log('Checkout: Items count:', items.length);
      console.log('Checkout: Selected address:', selectedAddressId);
      console.log('Checkout: Payment method:', paymentMethod);

      const orderData: OrderForm = {
        delivery_address_id: selectedAddressId,
        payment_method: paymentMethod,
        customer_notes: customerNotes
      };

      console.log('Checkout: Order data:', orderData);

      const order = await createOrder(orderData, items);

      console.log('Checkout: Order created successfully:', order.id);

      // Create notification
      await createNotification(
        'Order Placed Successfully',
        `Your order #${order.id.slice(0, 8)} has been placed and is being prepared.`,
        'order_update',
        order.id
      );

      // Clear cart
      clearCart();

      Alert.alert(
        'Order Placed!',
        `Your order has been successfully placed. Order ID: ${order.id.slice(0, 8)}`,
        [
          {
            text: 'View Orders',
            onPress: () => router.push('/orders')
          },
          {
            text: 'Continue Shopping',
            onPress: () => router.push('/menu')
          }
        ]
      );
    } catch (error) {
      console.error('Checkout: Error creating order:', error);
      Alert.alert('Error', 'Failed to place order. Please try again.');
    }
  };

  const calculateTotals = () => {
    const subtotal = getTotal();
    const deliveryFee = subtotal > 0 ? 50 : 0; // Fixed delivery fee
    const total = subtotal + deliveryFee;
    
    return { subtotal, deliveryFee, total };
  };

  const { subtotal, deliveryFee, total } = calculateTotals();

  if (addressesLoading) {
    return <LoadingSpinner fullScreen text="Loading addresses..." />;
  }

  if (!user) {
    return (
      <View style={styles.container}>
        <View style={styles.backButtonContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.emptyContainer}>
          <Ionicons name="person-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>Authentication Required</Text>
          <Text style={styles.emptyMessage}>
            Please sign in to continue with checkout.
          </Text>
          <Button 
            title="Sign In" 
            onPress={() => router.push('/sign-in')}
            style={styles.browseButton}
          />
        </View>
      </View>
    );
  }

  if (addresses.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.backButtonContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        
        <View style={styles.emptyContainer}>
          <Ionicons name="location-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>No delivery addresses</Text>
          <Text style={styles.emptyMessage}>
            You need to add a delivery address before you can place an order.
          </Text>
          <Button 
            title="Add Address" 
            onPress={() => router.push('/profile/addresses')}
            style={styles.browseButton}
          />
        </View>
      </View>
    );
  }

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.backButtonContainer}>
    <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
    >
            <Ionicons name="arrow-back" size={24} color={Colors.primary} />
          </TouchableOpacity>
      </View>
        
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyMessage}>
            Add some delicious items to your cart to continue with checkout.
          </Text>
          <Button 
            title="Browse Menu" 
            onPress={() => router.push('/menu')}
            style={styles.browseButton}
          />
        </View>
      </View>
    );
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
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
      {/* Order Summary */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Order Summary</Text>
          {items.map((item, index) => (
            <View key={index} style={styles.orderItem}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.product.name}</Text>
                <Text style={styles.itemQuantity}>x{item.quantity}</Text>
              </View>
              <Text style={styles.itemPrice}>
                {formatCurrency(item.unit_price * item.quantity)}
              </Text>
            </View>
          ))}
          
          <View style={styles.totalSection}>
        <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
          <Text style={styles.totalValue}>{formatCurrency(subtotal)}</Text>
        </View>
        <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Delivery Fee:</Text>
          <Text style={styles.totalValue}>{formatCurrency(deliveryFee)}</Text>
        </View>
            <View style={[styles.totalRow, styles.grandTotal]}>
              <Text style={styles.grandTotalLabel}>Total:</Text>
              <Text style={styles.grandTotalValue}>{formatCurrency(total)}</Text>
            </View>
        </View>
      </Card>

      {/* Delivery Address */}
      <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          <AddressSelector
            selectedAddressId={selectedAddressId}
            onAddressSelect={(address) => setSelectedAddressId(address.id)}
          />
      </Card>

      {/* Payment Method */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Payment Method</Text>
          <View style={styles.paymentOptions}>
            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'COD' && styles.selectedPayment
              ]}
              onPress={() => setPaymentMethod('COD')}
            >
              <Ionicons 
                name="cash-outline" 
                size={24} 
                color={paymentMethod === 'COD' ? Colors.primary : Colors.textSecondary} 
              />
              <Text style={[
                styles.paymentText,
                paymentMethod === 'COD' && styles.selectedPaymentText
              ]}>
                Cash on Delivery
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.paymentOption,
                paymentMethod === 'COP' && styles.selectedPayment
              ]}
              onPress={() => setPaymentMethod('COP')}
            >
              <Ionicons 
                name="card-outline" 
                size={24} 
                color={paymentMethod === 'COP' ? Colors.primary : Colors.textSecondary} 
              />
              <Text style={[
                styles.paymentText,
                paymentMethod === 'COP' && styles.selectedPaymentText
              ]}>
                Cash on Pickup
              </Text>
            </TouchableOpacity>
          </View>
      </Card>

      {/* Customer Notes */}
      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Additional Notes (Optional)</Text>
        <Text style={styles.notesSubtitle}>
          Any special instructions for your order?
        </Text>
        <Text style={styles.notesPlaceholder}>
          e.g., "Please ring the doorbell", "Leave at gate", etc.
        </Text>
      </Card>

      {/* Place Order Button */}
        <View style={styles.buttonContainer}>
          {/* Debug info */}
          <View style={styles.debugInfo}>
            <Text style={styles.debugText}>
              Addresses: {addresses.length} | Selected: {selectedAddressId ? 'Yes' : 'No'} | Loading: {orderLoading ? 'Yes' : 'No'}
            </Text>
          </View>
          
          <Button
            title={orderLoading ? "Placing Order..." : "Place Order"}
            onPress={handlePlaceOrder}
            disabled={orderLoading || !selectedAddressId}
            style={styles.placeOrderButton}
          />
        </View>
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
  scrollContent: {
    flexGrow: 1,
    paddingBottom: Layout.screenPadding + 40,
  },
  section: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.large,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Layout.spacing.small,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
  },
  itemQuantity: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
  },
  totalSection: {
    marginTop: Layout.spacing.medium,
    paddingTop: Layout.spacing.medium,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  totalLabel: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  totalValue: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
  },
  grandTotal: {
    marginTop: Layout.spacing.small,
    paddingTop: Layout.spacing.small,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  grandTotalLabel: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  grandTotalValue: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.primary,
  },
  paymentOptions: {
    gap: Layout.spacing.medium,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Layout.spacing.medium,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.medium,
  },
  selectedPayment: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  paymentText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginLeft: Layout.spacing.small,
  },
  selectedPaymentText: {
    color: Colors.primary,
    fontWeight: '500',
  },
  buttonContainer: {
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Layout.screenPadding + 20,
    paddingTop: Layout.spacing.medium,
  },
  placeOrderButton: {
    backgroundColor: Colors.primary,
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
    backgroundColor: Colors.primary,
  },
  debugInfo: {
    backgroundColor: Colors.surface,
    padding: Layout.spacing.small,
    borderRadius: Layout.borderRadius.small,
    marginBottom: Layout.spacing.small,
    alignSelf: 'flex-start',
  },
  debugText: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  notesSubtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.small,
    marginBottom: Layout.spacing.small,
  },
  notesPlaceholder: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
}); 