import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  FlatList,
  TextInput,
} from 'react-native';
import { Link, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../lib/supabase';
import Card from '../../../components/common/Card';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import Title from '../../../components/common/Title';
import StyledText from '../../../components/common/StyledText';
import { Colors, Layout, Styles, Strings, Fonts } from '../../../constants';
import { formatCurrency } from '../../../lib/utils';
import { Category, Product } from '../../../lib/types';
import { useSavedProducts } from '../../../hooks/useSavedProducts';



export default function MenuScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { isSaved, saveProduct, unsaveProduct, refresh: refreshSaved } = useSavedProducts();

  useEffect(() => {
    loadData();
    refreshSaved();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      await loadProducts();
    } catch (error) {
      console.error('Error loading menu data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        category:categories(name)
      `)
      .eq('is_available', true)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading products:', error);
      return;
    }

    setProducts(data || []);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Filter products based on search query
  const filterProducts = (query: string) => {
    if (!query.trim()) {
      setFilteredProducts(products);
      return;
    }

    const filtered = products.filter(product => 
      product.name.toLowerCase().includes(query.toLowerCase()) ||
      product.description?.toLowerCase().includes(query.toLowerCase()) ||
      product.category?.name.toLowerCase().includes(query.toLowerCase())
    );
    
    setFilteredProducts(filtered);
  };

  // Update filtered products when products or search query changes
  useEffect(() => {
    filterProducts(searchQuery);
  }, [products, searchQuery]);



  const renderProductItem = ({ item }: { item: Product }) => (
    <Card style={styles.productCard}>
      <View style={{ flexDirection: 'row' }}>
        <TouchableOpacity style={{ flex: 1 }} onPress={() => router.push(`/product/${item.id}`)}>
          <Image 
            source={{ uri: item.image_url || 'https://via.placeholder.com/150' }} 
            style={styles.productImage}
            resizeMode="cover"
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.heartButton}
          onPress={async () => {
            if (isSaved(item.id)) {
              const success = await unsaveProduct(item.id);
              if (success) refreshSaved();
            } else {
              const success = await saveProduct(item.id);
              if (success) refreshSaved();
            }
          }}
        >
          <Ionicons
            name={isSaved(item.id) ? 'heart' : 'heart-outline'}
            size={28}
            color={isSaved(item.id) ? Colors.error : Colors.primary}
          />
        </TouchableOpacity>
      </View>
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
  );

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading menu..." />;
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
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            value={searchQuery}
            onChangeText={(text) => setSearchQuery(text)}
            placeholderTextColor={Colors.textSecondary}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setSearchQuery('')}
            >
              <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* All Products */}
      <View style={styles.section}>
          <Title variant="h4" style={styles.sectionTitle}>All Products</Title>
          <FlatList
            data={filteredProducts}
            renderItem={renderProductItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="search-outline" size={64} color={Colors.textSecondary} />
                <Text style={styles.emptyTitle}>
                  {searchQuery ? 'No products found' : 'No products available'}
                </Text>
                <Text style={styles.emptyMessage}>
                  {searchQuery 
                    ? `No products match "${searchQuery}"`
                    : 'Check back later for our delicious menu items!'
                  }
                </Text>
              </View>
            }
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
    paddingTop: Layout.screenPadding + 60, // Account for back button
  },
  section: {
    marginBottom: Layout.spacing.large,
  },
  sectionTitle: {
    color: Colors.text,
    paddingHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  searchContainer: {
    paddingHorizontal: Layout.screenPadding,
    paddingVertical: Layout.spacing.medium,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
    paddingHorizontal: Layout.spacing.medium,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchIcon: {
    marginRight: Layout.spacing.small,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontFamily: Fonts.primary.regular,
  },
  clearButton: {
    marginLeft: Layout.spacing.small,
    padding: Layout.spacing.xs,
  },

  productCard: {
    marginHorizontal: Layout.screenPadding,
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
  heartButton: {
    position: 'absolute',
    top: Layout.spacing.small,
    right: Layout.spacing.small,
    zIndex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.spacing.xl,
    marginHorizontal: Layout.screenPadding,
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
}); 