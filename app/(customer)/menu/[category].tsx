import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  TextInput,
  FlatList,
} from 'react-native';
import { useLocalSearchParams, Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';
import Card from '../../../components/common/Card';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Styles, Strings } from '../../../constants';
import { formatCurrency } from '../../../lib/utils';
import { Category, Product } from '../../../lib/types';

export default function CategoryMenuScreen() {
  const { category } = useLocalSearchParams();
  const [categoryData, setCategoryData] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'price'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    if (category) {
      loadCategoryData();
      loadProducts();
    }
  }, [category, sortBy, sortOrder]);

  const loadCategoryData = async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('id', category)
      .single();

    if (error) {
      console.error('Error loading category:', error);
      return;
    }

    setCategoryData(data);
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('products')
        .select(`
          *,
          category:categories(name)
        `)
        .eq('category_id', category)
        .eq('is_available', true);

      // Apply sorting
      if (sortBy === 'name') {
        query = query.order('name', { ascending: sortOrder === 'asc' });
      } else if (sortBy === 'price') {
        query = query.order('base_price', { ascending: sortOrder === 'asc' });
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error loading products:', error);
        return;
      }

      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadCategoryData(), loadProducts()]);
    setRefreshing(false);
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleSortOrder = () => {
    setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
  };

  const renderProductItem = ({ item }: { item: Product }) => (
    <Link href={`/product/${item.id}`} asChild>
      <TouchableOpacity>
        <Card style={styles.productCard}>
          <Image 
            source={{ uri: item.image_url || 'https://via.placeholder.com/150' }} 
            style={styles.productImage}
            resizeMode="cover"
          />
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{item.name}</Text>
            <Text style={styles.productDescription} numberOfLines={2}>
              {item.description}
            </Text>
            <View style={styles.productFooter}>
              <Text style={styles.productPrice}>{formatCurrency(item.base_price || 0)}</Text>
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    </Link>
  );

  const renderSortButton = (type: 'name' | 'price', label: string) => (
    <TouchableOpacity
      style={[
        styles.sortButton,
        sortBy === type && styles.sortButtonActive
      ]}
      onPress={() => {
        if (sortBy === type) {
          toggleSortOrder();
        } else {
          setSortBy(type);
          setSortOrder('asc');
        }
      }}
    >
      <Text style={[
        styles.sortButtonText,
        sortBy === type && styles.sortButtonTextActive
      ]}>
        {label}
      </Text>
      {sortBy === type && (
        <Ionicons 
          name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} 
          size={16} 
          color={Colors.primary} 
        />
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading products..." />;
  }

  if (!categoryData) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color={Colors.error} />
        <Text style={styles.errorTitle}>Category Not Found</Text>
        <Text style={styles.errorMessage}>
          The category you're looking for doesn't exist.
        </Text>
        <Link href="/menu" asChild>
          <TouchableOpacity style={styles.errorButton}>
            <Text style={styles.errorButtonText}>Back to Menu</Text>
          </TouchableOpacity>
        </Link>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{categoryData.name}</Text>
        {categoryData.description && (
          <Text style={styles.subtitle}>{categoryData.description}</Text>
        )}
        <Text style={styles.productCount}>
          {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Search and Sort */}
      <View style={styles.controlsContainer}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={Colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search in this category..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.textTertiary}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.sortContainer}
        >
                           {renderSortButton('name', 'Name')}
                 {renderSortButton('price', 'Price')}
        </ScrollView>
      </View>

      {/* Products List */}
      <FlatList
        data={filteredProducts}
        renderItem={renderProductItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.productsList}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No products found</Text>
            <Text style={styles.emptyMessage}>
              {searchQuery 
                ? `No products match "${searchQuery}"`
                : 'No products available in this category'
              }
            </Text>
          </View>
        }
      />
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: Layout.spacing.small,
    marginRight: Layout.spacing.small,
  },
  title: {
    fontSize: Layout.fontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
    flex: 1,
  },
  subtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.small,
  },
  productCount: {
    fontSize: Layout.fontSize.small,
    color: Colors.textTertiary,
  },
  controlsContainer: {
    padding: Layout.screenPadding,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: Layout.borderRadius.medium,
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    marginBottom: Layout.spacing.medium,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: Layout.spacing.small,
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
  },
  sortContainer: {
    flexDirection: 'row',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    marginRight: Layout.spacing.small,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortButtonActive: {
    backgroundColor: Colors.primary + '20',
    borderColor: Colors.primary,
  },
  sortButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginRight: Layout.spacing.xs,
  },
  sortButtonTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  productsList: {
    padding: Layout.screenPadding,
  },
  productCard: {
    marginBottom: Layout.spacing.medium,
  },
  productImage: {
    width: '100%',
    height: 200,
    borderRadius: Layout.borderRadius.medium,
    marginBottom: Layout.spacing.small,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  productDescription: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.small,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: Layout.fontSize.large,
    fontWeight: 'bold',
    color: Colors.primary,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.spacing.xl,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.large,
    marginBottom: Layout.spacing.small,
  },
  emptyMessage: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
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
    backgroundColor: Colors.primary,
    paddingHorizontal: Layout.spacing.large,
    paddingVertical: Layout.spacing.medium,
    borderRadius: Layout.borderRadius.medium,
  },
  errorButtonText: {
    color: Colors.white,
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
  },
});