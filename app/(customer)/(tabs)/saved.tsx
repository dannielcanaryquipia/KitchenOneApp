import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../../hooks/useAuth';
import { useSavedProducts } from '../../../hooks/useSavedProducts';
import Card from '../../../components/common/Card';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../../constants';
import { formatCurrency } from '../../../lib/utils';

export default function SavedProductsScreen() {
  const { profile } = useAuth();
  const { 
    savedProducts, 
    loading, 
    error, 
    toggleSave, 
    refresh 
  } = useSavedProducts(profile?.id);
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const handleProductPress = (productId: string) => {
    router.push(`/product/${productId}`);
  };

  const handleToggleSave = async (productId: string) => {
    const success = await toggleSave(productId);
    if (!success) {
      Alert.alert('Error', 'Failed to update saved products');
    }
  };

  const renderProductCard = (savedProduct: any) => {
    const product = savedProduct.product;
    if (!product) return null;

    return (
      <Card key={savedProduct.id} style={styles.productCard}>
        <TouchableOpacity
          onPress={() => handleProductPress(product.id)}
          style={styles.productContent}
        >
          <Image
            source={{ uri: product.image_url || 'https://via.placeholder.com/150' }}
            style={styles.productImage}
            resizeMode="cover"
          />
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={1}>
              {product.name}
            </Text>
            <Text style={styles.productDescription} numberOfLines={2}>
              {product.description || 'No description available'}
            </Text>
            <View style={styles.productFooter}>
              <Text style={styles.productPrice}>
                {formatCurrency(product.base_price)}
              </Text>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={() => handleToggleSave(product.id)}
              >
                <Ionicons
                  name="heart"
                  size={20}
                  color="#FF6B6B"
                />
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Card>
    );
  };

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading saved products..." />;
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
        <Text style={styles.errorTitle}>Error Loading Products</Text>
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
        <Text style={styles.headerTitle}>Saved Products</Text>
        <Text style={styles.headerSubtitle}>
          {savedProducts.length} saved product{savedProducts.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {savedProducts.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No Saved Products</Text>
            <Text style={styles.emptyMessage}>
              Products you save will appear here. Start exploring our menu!
            </Text>
            <TouchableOpacity
              style={styles.exploreButton}
              onPress={() => router.push('/(customer)/(tabs)')}
            >
              <Text style={styles.exploreButtonText}>Explore Menu</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.productsList}>
            {savedProducts.map(renderProductCard)}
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
    marginBottom: Layout.spacing.xs,
  },
  headerSubtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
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
    justifyContent: 'space-between',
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
    marginBottom: Layout.spacing.small,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  productPrice: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
  },
  saveButton: {
    padding: Layout.spacing.small,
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
  exploreButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Layout.spacing.large,
    paddingVertical: Layout.spacing.medium,
    borderRadius: Layout.borderRadius.medium,
  },
  exploreButtonText: {
    color: Colors.white,
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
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
});