import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../hooks/useAuth';
import { useHomepageProducts, useCategories } from '../../../hooks/useProducts';
import { useSavedProducts } from '../../../hooks/useSavedProducts';
import { useNotifications } from '../../../hooks/useNotifications';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import Logo from '../../../components/common/Logo';
import Title from '../../../components/common/Title';
import StyledText from '../../../components/common/StyledText';
import { Colors, Layout, Styles, Strings, Fonts } from '../../../constants';
import { formatCurrency } from '../../../lib/utils';
import { supabase } from '../../../lib/supabase';
import { Category } from '../../../lib/types';

// Dynamic greeting function
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  if (hour < 21) return 'Evening';
  return 'Night';
};

// Responsive font size function
const getResponsiveFontSize = (baseSize: number) => {
  const { width } = Dimensions.get('window');
  if (width < 350) return baseSize - 2; // Small screens
  if (width > 400) return baseSize + 2; // Large screens
  return baseSize; // Medium screens
};

// Category icon mapping
const getCategoryIcon = (categoryName: string): string => {
  const name = categoryName.toLowerCase();
  
  if (name.includes('pizza')) return 'pizza';
  if (name.includes('pasta')) return 'restaurant';
  if (name.includes('burger') || name.includes('sandwich')) return 'fast-food';
  if (name.includes('drink') || name.includes('beverage') || name.includes('juice')) return 'cafe';
  if (name.includes('dessert') || name.includes('cake') || name.includes('ice cream')) return 'ice-cream';
  if (name.includes('salad')) return 'leaf';
  if (name.includes('soup')) return 'bowl';
  if (name.includes('rice') || name.includes('noodle')) return 'restaurant';
  if (name.includes('chicken') || name.includes('meat')) return 'restaurant';
  if (name.includes('fish') || name.includes('seafood')) return 'fish';
  if (name.includes('side') || name.includes('appetizer')) return 'restaurant';
  if (name.includes('breakfast')) return 'sunny';
  if (name.includes('lunch') || name.includes('dinner')) return 'time';
  
  // Default icon for unknown categories
  return 'restaurant';
};

export default function CustomerHomeScreen() {
  const { profile } = useAuth();
  // Enhanced products for homepage - shows more products
  const { products: recommendedProducts, loading: recommendedLoading, refresh: refreshRecommended } = useHomepageProducts();
  
  // Categories hook - optimized for React Native
  const { categories, loading: categoriesLoading, refresh: refreshCategories } = useCategories();
  
  // Notifications hook
  const { unreadCount } = useNotifications(profile?.id);
  
  // Future implementation: AI-based recommendations
  // const { recommendations: recommendedProducts, loading: recommendedLoading, refresh: refreshRecommended } = useRecommendations(profile?.id || '', 5);
  
  const { isSaved, saveProduct, unsaveProduct } = useSavedProducts(profile?.id);
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);
  const hasNotifications = unreadCount > 0;

  // Get dynamic greeting and responsive font sizes
  const greeting = getGreeting();
  const greetingFontSize = getResponsiveFontSize(32); // Much bigger for strong hierarchy
  const usernameFontSize = getResponsiveFontSize(16);
  const username = profile?.full_name?.split(' ')[0] || profile?.username || 'Guest';




  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refreshRecommended(),
      refreshCategories(),
    ]);
    setRefreshing(false);
  }, [refreshRecommended, refreshCategories]);



  const renderCategoryItem = (category: Category) => (
    <Link key={category.id} href={`/menu/${category.id}`} asChild>
      <TouchableOpacity style={styles.categoryItem}>
        <View style={styles.categoryIconContainer}>
          <Ionicons
            name={getCategoryIcon(category.name) as any}
            size={24}
            color="#000000"
          />
        </View>
        <Text style={styles.categoryName}>{category.name}</Text>
      </TouchableOpacity>
    </Link>
  );

  const renderProductCard = (product: any) => (
    <TouchableOpacity
      key={product.id}
      onPress={() => {
        console.log('Navigating to product:', product.id, product.name);
        router.push(`/product/${product.id}`);
      }}
    >
      <Card style={styles.productCard}>
        <View style={styles.productImageContainer}>
          <Image
            source={{ uri: product.image_url || 'https://via.placeholder.com/150' }} 
            style={styles.productImage}
            resizeMode="cover"
          />
          <TouchableOpacity
            style={styles.saveButton}
            onPress={(e) => {
              e.stopPropagation();
              if (isSaved(product.id)) {
                unsaveProduct(product.id);
              } else {
                saveProduct(product.id);
              }
            }}
          >
            <Ionicons
              name={isSaved(product.id) ? "heart" : "heart-outline"}
              size={20}
              color={isSaved(product.id) ? "#FF6B6B" : "#666"}
            />
          </TouchableOpacity>
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>{product.name || 'Unnamed Product'}</Text>
          <Text style={styles.productDescription} numberOfLines={2}>
            {product.description || 'No description available'}
          </Text>
          <View style={styles.productFooter}>
            <Text style={styles.productPrice}>{formatCurrency(product.base_price || 0)}</Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.greetingContainer}>
          <Text style={[styles.greeting, { fontSize: greetingFontSize }]}>
            Good {greeting}, {username}
          </Text>
          <StyledText variant="body2" color={Colors.textSecondary} style={styles.subtitle}>
            What would you like to order today?
          </StyledText>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() => router.push('/notifications')}
          >
            <Ionicons
              name={hasNotifications ? "notifications" : "notifications-outline"} 
              size={32}
              color="#000000"
            />
            {hasNotifications && <View style={styles.notificationDot} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* Categories */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Title variant="h4" style={styles.sectionTitle}>Categories</Title>
        </View>
        {categoriesLoading ? (
          <View style={styles.loadingContainer}>
            <LoadingSpinner size="small" />
          </View>
        ) : categories.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.categoriesContainer}>
              {categories.map(renderCategoryItem)}
            </View>
          </ScrollView>
        ) : (
          <View style={styles.emptyContainer}>
            <StyledText variant="body2" color={Colors.textSecondary} style={styles.emptyText}>
              No categories available
            </StyledText>
          </View>
        )}
      </View>

      {/* Recommended Products */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Title variant="h4" style={styles.sectionTitle}>Recommended for You</Title>
          <Button
            title="View All"
            onPress={() => router.push('/menu')}
            variant="ghost"
            size="small"
          />
        </View>
        {recommendedLoading ? (
          <View style={styles.loadingContainer}>
            <LoadingSpinner size="small" />
          </View>
        ) : recommendedProducts.length > 0 ? (
          <View style={styles.recommendedGridContainer}>
            {recommendedProducts.map((product, index) => (
              <View key={product.id} style={styles.gridItem}>
                {renderProductCard(product)}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <StyledText variant="body2" color={Colors.textSecondary} style={styles.emptyText}>
              No recommendations available
            </StyledText>
          </View>
        )}
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Title variant="h4" style={styles.sectionTitle}>Quick Actions</Title>
        </View>
        <View style={styles.quickActionsContainer}>
          {/* Track Orders */}
          <TouchableOpacity 
            style={styles.quickAction}
            onPress={() => router.push('/(customer)/orders')}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: Colors.primary + '20' }]}>
              <Ionicons name="list" size={24} color={Colors.primary} />
            </View>
            <Text style={styles.quickActionText}>Track Orders</Text>
          </TouchableOpacity>

          {/* Manage Addresses */}
          <TouchableOpacity 
            style={styles.quickAction}
            onPress={() => router.push('/(customer)/profile/addresses')}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: Colors.secondary + '20' }]}>
              <Ionicons name="location" size={24} color={Colors.secondary} />
            </View>
            <Text style={styles.quickActionText}>Manage Addresses</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Bottom spacing */}
      <View style={styles.bottomSpacing} />
    </ScrollView>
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
    padding: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
  },
  greetingContainer: {
    flex: 1,
    marginRight: Layout.spacing.medium,
  },
  greeting: {
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
    fontFamily: Fonts.primary.semiBold,
    fontWeight: '500',
  },
  username: {
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
    fontFamily: Fonts.primary.semiBold,
    fontWeight: '500',
  },
  subtitle: {
    // Styling handled by StyledText component
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  section: {
    marginBottom: Layout.spacing.large,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  sectionTitle: {
    color: Colors.text,
  },


  productsContainer: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
  },
  recommendedGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Layout.screenPadding,
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    marginBottom: Layout.spacing.medium,
  },
  categoriesContainer: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
  },
  categoryItem: {
    alignItems: 'center',
    marginRight: Layout.spacing.large,
    minWidth: 80,
  },
  categoryIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.small,
  },
  categoryName: {
    color: '#000000',
    textAlign: 'center',
    fontFamily: Fonts.primary.semiBold,
    fontSize: Layout.fontSize.xs,
  },
  productCard: {
    width: '100%',
    padding: Layout.spacing.small,
  },

  productImageContainer: {
    position: 'relative',
    marginBottom: Layout.spacing.small,
  },
  productImage: {
    width: '100%',
    height: 120,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.surface,
  },
  saveButton: {
    position: 'absolute',
    top: Layout.spacing.small,
    right: Layout.spacing.small,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.white + 'CC',
    alignItems: 'center',
    justifyContent: 'center',
    ...Layout.shadow.small,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
    fontFamily: Fonts.primary.semiBold,
  },
  productDescription: {
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.small,
    fontFamily: Fonts.primary.regular,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productPrice: {
    color: Colors.primary,
    fontFamily: Fonts.primary.bold,
  },
  quickActionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    padding: Layout.spacing.large,
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
    marginHorizontal: Layout.spacing.small,
    ...Layout.shadow.small,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.small,
  },
  quickActionText: {
    color: Colors.text,
    marginTop: Layout.spacing.small,
    textAlign: 'center',
    fontFamily: Fonts.primary.medium,
  },

  loadingContainer: {
    padding: Layout.spacing.large,
    alignItems: 'center',
  },
  emptyContainer: {
    padding: Layout.spacing.large,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  bottomSpacing: {
    height: 100,
  },
});