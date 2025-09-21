import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Styles, Strings } from '../../../constants';
import { formatCurrency } from '../../../lib/utils';
import { Product, PizzaOption, Crust } from '../../../lib/types';
import { useSavedProducts } from '../../../hooks/useSavedProducts';
import { useCart } from '../../../hooks/useCart';

const { width } = Dimensions.get('window');

interface CustomizationState {
  selectedSize: PizzaOption | null;
  selectedCrust: Crust | null;
  quantity: number;
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const { isSaved, saveProduct, unsaveProduct, refresh } = useSavedProducts();
  const { addItem, getItemCount } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [pizzaOptions, setPizzaOptions] = useState<PizzaOption[]>([]);
  const [crusts, setCrusts] = useState<Crust[]>([]);
  const [loading, setLoading] = useState(true);
  const [customization, setCustomization] = useState<CustomizationState>({
    selectedSize: null,
    selectedCrust: null,
    quantity: 1,
  });

  useEffect(() => {
    if (id) {
      loadProductData();
      // Refresh saved products state to ensure accuracy
      refresh();
    }
  }, [id]);

  const loadProductData = async () => {
    try {
      setLoading(true);
      // Load all data in parallel for better performance
      const [productResult, pizzaOptionsResult, crustsResult] = await Promise.allSettled([
        loadProduct(),
        loadPizzaOptions(),
        loadCrusts(),
      ]);
      
      // Handle any errors gracefully
      if (productResult.status === 'rejected') {
        console.error('Error loading product:', productResult.reason);
      }
      if (pizzaOptionsResult.status === 'rejected') {
        console.error('Error loading pizza options:', pizzaOptionsResult.reason);
      }
      if (crustsResult.status === 'rejected') {
        console.error('Error loading crusts:', crustsResult.reason);
      }
    } catch (error) {
      console.error('Error loading product data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProduct = async () => {
    try {
      console.log('Loading product with ID:', id);
      
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          description,
          base_price,
          image_url,
          is_available,
          is_recommended,
          created_at,
          updated_at,
          category:categories(name)
        `)
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error loading product:', error);
        return;
      }

      if (!data) {
        console.error('Product not found for ID:', id);
        return;
      }

      console.log('Product data loaded:', data);

      // Transform the data to match Product type
      const transformedData = {
        ...data,
        category: Array.isArray(data.category) ? data.category[0] : data.category,
      } as Product;

      console.log('Transformed product data:', transformedData);
      setProduct(transformedData);
    } catch (error) {
      console.error('Error in loadProduct:', error);
    }
  };

  const loadPizzaOptions = async () => {
    const { data, error } = await supabase
      .from('pizza_options')
      .select(`
        *,
        crust:crusts(*)
      `)
      .eq('product_id', id);

    if (error) {
      console.error('Error loading pizza options:', error);
      return;
    }

    setPizzaOptions(data || []);
  };

  const loadCrusts = async () => {
    const { data, error } = await supabase
      .from('crusts')
      .select('*');

    if (error) {
      console.error('Error loading crusts:', error);
      return;
    }

    setCrusts(data || []);
  };



  const updateQuantity = (newQuantity: number) => {
    if (newQuantity < 1) return;
    setCustomization(prev => ({ ...prev, quantity: newQuantity }));
  };

  const selectSize = (option: PizzaOption) => {
    setCustomization(prev => ({ 
      ...prev, 
      selectedSize: option,
      selectedCrust: option.crust || null 
    }));
  };

  const selectCrust = (crust: Crust) => {
    setCustomization(prev => ({ ...prev, selectedCrust: crust }));
  };

  const calculateTotalPrice = () => {
    if (!product) return 0;
    
    let basePrice = product.base_price;
    
    // Add pizza option price if selected
    if (customization.selectedSize) {
      basePrice = customization.selectedSize.price;
    }
    
    return basePrice * customization.quantity;
  };

  const addToCart = () => {
    if (!product) return;

    // Validate pizza customization
    if (pizzaOptions.length > 0) {
      if (!customization.selectedSize) {
        Alert.alert('Please select a size');
        return;
      }
      if (!customization.selectedCrust) {
        Alert.alert('Please select a crust');
        return;
      }
    }

    // Prepare customization data for cart
    const cartCustomization = {
      size: customization.selectedSize?.size,
      crust: customization.selectedCrust?.name,
      pizza_option_id: customization.selectedSize?.id,
    };

    // Add to cart using the real cart hook
    addItem(product, customization.quantity, cartCustomization);

    // Show success message with cart count
    const cartCount = getItemCount();
    Alert.alert(
      'Added to Cart',
      `${customization.quantity}x ${product.name} has been added to your cart!`,
      [
        { text: 'Continue Shopping', style: 'cancel' },
        { 
          text: `View Cart (${cartCount})`, 
          onPress: () => router.push('/cart') 
        }
      ]
    );
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading product..." />;
  }

  if (!product) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color={Colors.error} />
        <Text style={styles.errorTitle}>Product Not Found</Text>
        <Text style={styles.errorMessage}>
          The product you're looking for doesn't exist.
        </Text>
        <Button
          title="Back to Menu"
          onPress={() => router.back()}
          style={styles.errorButton}
        />
      </View>
    );
  }

  const isPizza = pizzaOptions.length > 0;
  const totalPrice = calculateTotalPrice();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Product Image */}
      <View style={styles.imageContainer}>
        <Image 
          source={{ uri: product.image_url || 'https://via.placeholder.com/400' }} 
          style={styles.productImage}
          resizeMode="cover"
        />
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* Product Info */}
      <View style={styles.content}>
        <Text style={styles.productName}>{product.name || 'Unnamed Product'}</Text>
        <Text style={styles.productDescription}>{product.description || 'No description available'}</Text>
        
        <View style={styles.productMetaContainer}>
          <Text style={styles.categoryText}>
            {product.category?.name}
          </Text>
          <TouchableOpacity 
            style={styles.saveButton}
            onPress={async () => {
              if (isSaved(product.id)) {
                const success = await unsaveProduct(product.id);
                if (success) {
                  // Refresh the saved state to update the heart icon
                  refresh();
                }
              } else {
                const success = await saveProduct(product.id);
                if (success) {
                  // Refresh the saved state to update the heart icon
                  refresh();
                }
              }
            }}
          >
            <Ionicons 
              name={isSaved(product.id) ? "heart" : "heart-outline"} 
              size={24} 
              color={isSaved(product.id) ? Colors.error : Colors.primary} 
            />
          </TouchableOpacity>
        </View>

        {/* Base Price */}
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>Base Price:</Text>
          <Text style={styles.basePrice}>{formatCurrency(product.base_price || 0)}</Text>
        </View>

        {/* Pizza Customization */}
        {isPizza && (
          <>
            {/* Size Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Size</Text>
              <View style={styles.optionsContainer}>
                {pizzaOptions.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[
                      styles.optionButton,
                      customization.selectedSize?.id === option.id && styles.optionButtonActive
                    ]}
                    onPress={() => selectSize(option)}
                  >
                    <Text style={[
                      styles.optionText,
                      customization.selectedSize?.id === option.id && styles.optionTextActive
                    ]}>
                      {option.size}
                    </Text>
                    <Text style={[
                      styles.optionPrice,
                      customization.selectedSize?.id === option.id && styles.optionPriceActive
                    ]}>
                      {formatCurrency(option.price)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Crust Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Crust</Text>
              <View style={styles.optionsContainer}>
                {crusts.map((crust) => (
                  <TouchableOpacity
                    key={crust.id}
                    style={[
                      styles.optionButton,
                      customization.selectedCrust?.id === crust.id && styles.optionButtonActive
                    ]}
                    onPress={() => selectCrust(crust)}
                  >
                    <Text style={[
                      styles.optionText,
                      customization.selectedCrust?.id === crust.id && styles.optionTextActive
                    ]}>
                      {crust.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>


          </>
        )}

        {/* Quantity Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quantity</Text>
          <View style={styles.quantityContainer}>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => updateQuantity(customization.quantity - 1)}
            >
              <Ionicons name="remove" size={20} color={Colors.primary} />
            </TouchableOpacity>
            <Text style={styles.quantityText}>{customization.quantity}</Text>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => updateQuantity(customization.quantity + 1)}
            >
              <Ionicons name="add" size={20} color={Colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Total Price */}
        <Card style={styles.totalCard}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Price:</Text>
            <Text style={styles.totalPrice}>{formatCurrency(totalPrice)}</Text>
          </View>
        </Card>

        {/* Add to Cart Button */}
        <Button
          title="Add to Cart"
          onPress={addToCart}
          fullWidth
          style={styles.addToCartButton}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  imageContainer: {
    position: 'relative',
    height: 300,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: Layout.screenPadding,
  },
  productName: {
    fontSize: Layout.fontSize.xxxl,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Layout.spacing.small,
  },
  productDescription: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    lineHeight: Layout.lineHeight.medium,
    marginBottom: Layout.spacing.medium,
  },
  productMetaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.large,
  },
  saveButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryText: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    backgroundColor: Colors.primary + '20',
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.large,
  },
  priceLabel: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  basePrice: {
    fontSize: Layout.fontSize.xl,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  section: {
    marginBottom: Layout.spacing.large,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  sectionSubtitle: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.medium,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  optionButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    marginRight: Layout.spacing.small,
    marginBottom: Layout.spacing.small,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionButtonActive: {
    backgroundColor: Colors.primary + '20',
    borderColor: Colors.primary,
  },
  optionText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontWeight: '500',
  },
  optionTextActive: {
    color: Colors.primary,
  },
  optionPrice: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.xs,
  },
  optionPriceActive: {
    color: Colors.primary,
  },

  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    fontSize: Layout.fontSize.xl,
    fontWeight: 'bold',
    color: Colors.text,
    marginHorizontal: Layout.spacing.xl,
    minWidth: 40,
    textAlign: 'center',
  },
  totalCard: {
    marginBottom: Layout.spacing.large,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  totalPrice: {
    fontSize: Layout.fontSize.xxl,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  addToCartButton: {
    marginBottom: Layout.spacing.large,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.screenPadding,
  },
  errorTitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.large,
    marginBottom: Layout.spacing.small,
  },
  errorMessage: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Layout.spacing.xl,
  },
  errorButton: {
    marginTop: Layout.spacing.large,
  },
});