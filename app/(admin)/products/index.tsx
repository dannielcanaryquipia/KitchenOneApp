import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  Alert,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../hooks/useAuth';
import { useAdminProducts } from '../../../hooks/useAdminProducts';
import Card from '../../../components/common/Card';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import Button from '../../../components/common/Button';
import { Colors, Layout, Fonts } from '../../../constants';
import { formatCurrency } from '../../../lib/utils';

export default function AdminProductsScreen() {
  const { profile } = useAuth();
  const {
    products,
    categories,
    loading,
    error,
    hasMore,
    loadMore,
    createProduct,
    updateProduct,
    deleteProduct,
    toggleProductAvailability,
    createCategory,
    deleteCategory,
  } = useAdminProducts();
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    // Call loadMore with a flag to indicate a refresh
    // The actual implementation in the hook will handle the refresh
    await loadMore();
    setRefreshing(false);
  }, [loadMore]);

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || product.category_id === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleCreateProduct = () => {
    router.push('/(admin)/products/new');
  };

  const handleEditProduct = (productId: string) => {
    router.push(`/(admin)/products/${productId}`);
  };

  const handleDeleteProduct = (productId: string, productName: string) => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${productName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteProduct(productId);
            if (!success) {
              Alert.alert('Error', 'Failed to delete product');
            }
          }
        }
      ]
    );
  };

  const handleToggleAvailability = async (productId: string, currentStatus: boolean) => {
    const success = await toggleProductAvailability(productId);
    if (!success) {
      Alert.alert('Error', 'Failed to update product availability');
    }
  };

  const handleToggleRecommended = async (productId: string, currentStatus: boolean) => {
    const success = await updateProduct(productId, { is_recommended: !currentStatus });
    if (!success) {
      Alert.alert('Error', 'Failed to update recommended status');
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert('Error', 'Please enter a category name');
      return;
    }

    const success = await createCategory(newCategoryName.trim());
    if (success) {
      setNewCategoryName('');
      setShowAddCategory(false);
      Alert.alert('Success', 'Category created successfully');
    } else {
      Alert.alert('Error', 'Failed to create category');
    }
  };

  const handleDeleteCategory = async (categoryId: string, categoryName: string) => {
    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete the category "${categoryName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategory(categoryId);
              Alert.alert('Success', 'Category deleted successfully');
            } catch (error) {
              Alert.alert(
                'Error',
                error instanceof Error ? error.message : 'Failed to delete category'
              );
            }
          }
        }
      ]
    );
  };

  const renderProductCard = (product: any) => (
    <Card key={product.id} style={styles.productCard}>
      <View style={styles.productContent}>
        <Image
          source={{ uri: product.image_url || 'https://via.placeholder.com/150' }}
          style={[styles.productImage, { 
            borderRadius: Layout.borderRadius.medium,
            backgroundColor: Colors.surface 
          }]}
          resizeMode="cover"
        />
        <View style={styles.productInfo}>
          <View style={styles.productHeader}>
            <Text style={styles.productName} numberOfLines={1}>
              {product.name}
            </Text>
            <View style={styles.productBadges}>
              {product.is_recommended && (
                <View style={[styles.badge, styles.recommendedBadge]}>
                  <Text style={styles.badgeText}>Recommended</Text>
                </View>
              )}
              {product.is_featured && (
                <View style={[styles.badge, styles.featuredBadge]}>
                  <Text style={styles.badgeText}>Featured</Text>
                </View>
              )}
            </View>
          </View>
          <Text style={styles.productDescription} numberOfLines={2}>
            {product.description || 'No description'}
          </Text>
          <Text style={styles.productCategory}>
            {product.category?.name || 'No category'}
          </Text>
          <Text style={styles.productPrice}>
            {formatCurrency(product.base_price)}
          </Text>
          <View style={styles.productStatus}>
            <View style={[
              styles.statusIndicator,
              { backgroundColor: product.is_available ? Colors.success : Colors.error }
            ]} />
            <Text style={styles.statusText}>
              {product.is_available ? 'Available' : 'Unavailable'}
            </Text>
          </View>
        </View>
        <View style={styles.productActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleEditProduct(product.id)}
          >
            <Ionicons name="create-outline" size={20} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleToggleAvailability(product.id, product.is_available)}
          >
            <Ionicons
              name={product.is_available ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={Colors.warning}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDeleteProduct(product.id, product.name)}
          >
            <Ionicons name="trash-outline" size={20} color={Colors.error} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionButton,
              product.is_recommended && styles.recommendedButton
            ]}
            onPress={() => handleToggleRecommended(product.id, product.is_recommended)}
          >
            <Ionicons 
              name={product.is_recommended ? "star" : "star-outline"} 
              size={20} 
              color={product.is_recommended ? Colors.warning : Colors.textSecondary} 
            />
          </TouchableOpacity>
        </View>
      </View>
    </Card>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading products..." />;
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
        <Text style={styles.errorTitle}>Error Loading Products</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Product Management</Text>
      </View>

      {/* Search and Filters */}
      <View style={styles.filtersContainer}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={Colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.textSecondary}
          />
        </View>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryFilter}>
          <View style={styles.categoryChipContainer}>
            <TouchableOpacity
              style={[
                styles.categoryChip,
                !selectedCategory && styles.activeCategoryChip
              ]}
              onPress={() => setSelectedCategory(null)}
            >
              <Text style={[
                styles.categoryChipText,
                !selectedCategory && styles.activeCategoryChipText,
                { textAlign: 'center' }
              ]}>
                All
              </Text>
            </TouchableOpacity>
          </View>
          {categories.map(category => (
            <View key={category.id} style={styles.categoryChipContainer}>
              <TouchableOpacity
                style={[
                  styles.categoryChip,
                  selectedCategory === category.id && styles.activeCategoryChip
                ]}
                onPress={() => setSelectedCategory(category.id)}
              >
                <Text style={[
                  styles.categoryChipText,
                  selectedCategory === category.id && styles.activeCategoryChipText,
                  { textAlign: 'center' }
                ]} numberOfLines={1}>
                  {category.name}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteCategoryButton}
                onPress={() => handleDeleteCategory(category.id, category.name)}
              >
                <Ionicons name="close" size={16} color={Colors.error} />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity
            style={styles.addCategoryButton}
            onPress={() => setShowAddCategory(true)}
          >
            <Ionicons name="add" size={16} color={Colors.primary} />
            <Text style={styles.addCategoryText}>Add Category</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredProducts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>
              {searchQuery || selectedCategory ? 'No Products Found' : 'No Products'}
            </Text>
            <Text style={styles.emptyMessage}>
              {searchQuery || selectedCategory
                ? 'Try adjusting your search or filter criteria.'
                : 'Start by creating your first product.'
              }
            </Text>
            <Button
              title="Create Product"
              onPress={handleCreateProduct}
              style={styles.createButton}
            />
          </View>
        ) : (
          <View style={styles.productsList}>
            {filteredProducts.map(renderProductCard)}
            {hasMore && (
              <TouchableOpacity style={styles.loadMoreButton} onPress={loadMore}>
                <Text style={styles.loadMoreText}>Load More</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* Add Category Modal */}
      {showAddCategory && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Category</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Category name"
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              placeholderTextColor={Colors.textSecondary}
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => {
                  setShowAddCategory(false);
                  setNewCategoryName('');
                }}
                variant="ghost"
                style={styles.modalButton}
              />
              <Button
                title="Create"
                onPress={handleCreateCategory}
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  categoryChipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
    marginBottom: 8,
    height: 40, // Fixed height for all category chips
  },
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
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
  },
  addButton: {
    backgroundColor: Colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filtersContainer: {
    paddingHorizontal: Layout.screenPadding,
    paddingBottom: Layout.spacing.medium,
    backgroundColor: Colors.surface,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: Layout.borderRadius.medium,
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    marginBottom: Layout.spacing.medium,
  },
  searchInput: {
    flex: 1,
    marginLeft: Layout.spacing.small,
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
  },
  categoryFilter: {
    marginBottom: Layout.spacing.small,
  },
  categoryChip: {
    paddingHorizontal: Layout.spacing.medium,
    height: 40, // Fixed height
    minWidth: 80, // Minimum width for better touch targets
    backgroundColor: Colors.background,
    borderRadius: Layout.borderRadius.medium,
    marginRight: Layout.spacing.small,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeCategoryChip: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryChipText: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  activeCategoryChipText: {
    color: Colors.white,
  },
  addCategoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40, // Match other category chips
    paddingHorizontal: Layout.spacing.medium,
    backgroundColor: Colors.background,
    borderRadius: Layout.borderRadius.medium,
    marginRight: Layout.spacing.small,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    minWidth: 120,
    ...Layout.shadow.small,
  },
  addCategoryText: {
    fontSize: Layout.fontSize.small,
    color: Colors.primary,
    fontFamily: Fonts.primary.medium,
    marginLeft: Layout.spacing.small,
    textAlign: 'center',
  },
  deleteCategoryButton: {
    position: 'absolute',
    right: -6,
    top: -6,
    backgroundColor: Colors.background,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.error,
  },
  content: {
    flex: 1,
  },
  productsList: {
    padding: Layout.screenPadding,
  },
  productCard: {
    marginBottom: Layout.spacing.medium,
  },
  productContent: {
    flexDirection: 'row',
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.surface,
  },
  productInfo: {
    flex: 1,
    marginLeft: Layout.spacing.medium,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Layout.spacing.xs,
  },
  productName: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  productBadges: {
    flexDirection: 'row',
    marginLeft: Layout.spacing.small,
  },
  badge: {
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: 2,
    borderRadius: Layout.borderRadius.small,
    marginLeft: Layout.spacing.xs,
  },
  recommendedBadge: {
    backgroundColor: Colors.success + '20',
  },
  featuredBadge: {
    backgroundColor: Colors.warning + '20',
  },
  badgeText: {
    fontSize: Layout.fontSize.xs,
    color: Colors.text,
    fontWeight: '500',
  },
  productDescription: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  productCategory: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
    marginBottom: Layout.spacing.xs,
  },
  productPrice: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: Layout.spacing.xs,
  },
  productStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Layout.spacing.xs,
  },
  statusText: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textSecondary,
  },
  productActions: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: Layout.spacing.medium,
  },
  actionButton: {
    padding: Layout.spacing.small,
    marginBottom: Layout.spacing.xs,
    borderRadius: 20,
  },
  recommendedButton: {
    backgroundColor: Colors.warning + '20',
  },
  loadMoreButton: {
    backgroundColor: Colors.surface,
    padding: Layout.spacing.medium,
    borderRadius: Layout.borderRadius.medium,
    alignItems: 'center',
    marginTop: Layout.spacing.medium,
  },
  loadMoreText: {
    color: Colors.primary,
    fontSize: Layout.fontSize.medium,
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
  createButton: {
    marginTop: Layout.spacing.medium,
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
    padding: Layout.spacing.large,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
    textAlign: 'center',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.medium,
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    marginBottom: Layout.spacing.large,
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