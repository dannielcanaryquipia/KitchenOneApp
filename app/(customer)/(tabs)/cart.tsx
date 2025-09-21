import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import { Colors, Layout, Styles, Strings } from '../../../constants';
import { formatCurrency } from '../../../lib/utils';
import { useCart } from '../../../hooks/useCart';

export default function CartScreen() {
  const { 
    items: cartItems, 
    removeItem, 
    updateQuantity, 
    getTotal, 
    getItemCount,
    clearCart 
  } = useCart();

  const handleUpdateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      Alert.alert(
        'Remove Item',
        'Do you want to remove this item from your cart?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: () => removeItem(itemId) },
        ]
      );
      return;
    }

    updateQuantity(itemId, newQuantity);
  };

  const handleRemoveItem = (itemId: string) => {
    Alert.alert(
      'Remove Item',
      'Are you sure you want to remove this item from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removeItem(itemId) },
      ]
    );
  };

  const handleClearCart = () => {
    Alert.alert(
      'Clear Cart',
      'Are you sure you want to remove all items from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear All', style: 'destructive', onPress: () => clearCart() },
      ]
    );
  };

  const calculateTotals = () => {
    const subtotal = getTotal();
    const deliveryFee = subtotal > 0 ? 50 : 0;
    const total = subtotal + deliveryFee;

    return { subtotal, deliveryFee, total };
  };

  const { subtotal, deliveryFee, total } = calculateTotals();

  const renderCartItem = (item: any) => (
    <Card key={item.id} style={styles.cartItem}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemName}>{item.product.name || 'Unnamed Product'}</Text>
        <TouchableOpacity
          onPress={() => handleRemoveItem(item.id)}
          style={styles.removeButton}
        >
          <Ionicons name="close" size={20} color={Colors.error} />
        </TouchableOpacity>
      </View>

      <View style={styles.itemDetails}>
        <Text style={styles.itemPrice}>{formatCurrency(item.unit_price)}</Text>
        
        {item.customization && (
          <View style={styles.customizationContainer}>
            {item.customization.size && item.customization.crust && (
          <View style={styles.pizzaOptions}>
            <Text style={styles.optionText}>
                  Size: {item.customization.size} | Crust: {item.customization.crust}
            </Text>
          </View>
        )}
          </View>
        )}
      </View>

      <View style={styles.itemFooter}>
        <View style={styles.quantityContainer}>
          <TouchableOpacity
            onPress={() => handleUpdateQuantity(item.id, item.quantity - 1)}
            style={styles.quantityButton}
          >
            <Ionicons name="remove" size={20} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.quantityText}>{item.quantity}</Text>
          <TouchableOpacity
            onPress={() => handleUpdateQuantity(item.id, item.quantity + 1)}
            style={styles.quantityButton}
          >
            <Ionicons name="add" size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        <Text style={styles.itemTotal}>{formatCurrency(item.unit_price * item.quantity)}</Text>
      </View>
    </Card>
  );

  if (cartItems.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="cart-outline" size={80} color={Colors.textSecondary} />
        <Text style={styles.emptyTitle}>Your cart is empty</Text>
        <Text style={styles.emptySubtitle}>
          Add some delicious items to get started!
        </Text>
        <Link href="/" asChild>
          <Button
            title="Browse Menu"
            onPress={() => {}}
            style={styles.browseButton}
          />
        </Link>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
        <Text style={styles.title}>Shopping Cart</Text>
          <TouchableOpacity onPress={handleClearCart} style={styles.clearButton}>
            <Ionicons name="trash-outline" size={20} color={Colors.error} />
          </TouchableOpacity>
        </View>
        <Text style={styles.itemCount}>{getItemCount()} items</Text>
      </View>

      <ScrollView style={styles.cartList} showsVerticalScrollIndicator={false}>
        {cartItems.map(renderCartItem)}
      </ScrollView>

      <Card style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Order Summary</Text>
        
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Subtotal</Text>
          <Text style={styles.summaryValue}>{formatCurrency(subtotal)}</Text>
        </View>
        
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Delivery Fee</Text>
          <Text style={styles.summaryValue}>{formatCurrency(deliveryFee)}</Text>
        </View>
        
        <View style={styles.divider} />
        
        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
        </View>

        <Link href="/checkout" asChild>
          <Button
            title="Proceed to Checkout"
            onPress={() => {}}
            fullWidth
            style={styles.checkoutButton}
          />
        </Link>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    padding: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.xs,
  },
  title: {
    fontSize: Layout.fontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
  },
  clearButton: {
    padding: Layout.spacing.small,
  },
  itemCount: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  cartList: {
    flex: 1,
    padding: Layout.screenPadding,
  },
  cartItem: {
    marginBottom: Layout.spacing.medium,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  itemName: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  removeButton: {
    padding: Layout.spacing.xs,
  },
  itemDetails: {
    marginBottom: Layout.spacing.medium,
  },
  itemPrice: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: Layout.spacing.xs,
  },
  customizationContainer: {
    marginTop: Layout.spacing.xs,
  },
  pizzaOptions: {
    marginBottom: Layout.spacing.xs,
  },
  optionText: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },

  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginHorizontal: Layout.spacing.medium,
    minWidth: 30,
    textAlign: 'center',
  },
  itemTotal: {
    fontSize: Layout.fontSize.large,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  summaryCard: {
    margin: Layout.screenPadding,
    marginTop: 0,
  },
  summaryTitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  summaryLabel: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Layout.spacing.medium,
  },
  totalLabel: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  totalValue: {
    fontSize: Layout.fontSize.large,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  checkoutButton: {
    marginTop: Layout.spacing.large,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.screenPadding,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.large,
    marginBottom: Layout.spacing.small,
  },
  emptySubtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Layout.spacing.xl,
  },
  browseButton: {
    marginTop: Layout.spacing.large,
  },
}); 