import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useProduct } from '../../../hooks/useProducts';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout } from '../../../constants';
import { formatCurrency } from '../../../lib/utils';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { product, loading, error } = useProduct(id as string);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    base_price: '',
    image_url: '',
    is_available: true,
    is_recommended: false,
    preparation_time_minutes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        description: product.description || '',
        base_price: product.base_price?.toString() || '',
        image_url: product.image_url || '',
        is_available: product.is_available || false,
        is_recommended: product.is_recommended || false,
        preparation_time_minutes: product.preparation_time_minutes?.toString() || '',
      });
    }
  }, [product]);

  const handleSave = async () => {
    if (!product) return;

    setSaving(true);
    try {
      // Here you would implement the actual update logic
      // For now, we'll just show a success message
      Alert.alert('Success', 'Product updated successfully!');
      setIsEditing(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Product',
      'Are you sure you want to delete this product? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // Here you would implement the actual delete logic
            Alert.alert('Success', 'Product deleted successfully!');
            router.back();
          },
        },
      ]
    );
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading product..." />;
  }

  if (error || !product) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
          <Text style={styles.errorTitle}>Product Not Found</Text>
          <Text style={styles.errorText}>
            {error || 'The product you are looking for does not exist.'}
          </Text>
          <Button
            title="Go Back"
            onPress={() => router.back()}
            style={styles.errorButton}
          />
        </View>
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
        <Text style={styles.headerTitle}>
          {isEditing ? 'Edit Product' : 'Product Details'}
        </Text>
        <TouchableOpacity
          onPress={() => setIsEditing(!isEditing)}
          style={styles.editButton}
        >
          <Ionicons
            name={isEditing ? 'close' : 'create-outline'}
            size={24}
            color={Colors.primary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Product Image */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: product.image_url || '' }}
            style={[styles.productImage, { borderRadius: Layout.borderRadius.medium }]}
            resizeMode="cover"
            defaultSource={{ uri: 'https://via.placeholder.com/150' }}
          />
        </View>

        {/* Product Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Product Information</Text>
          {/* ... */}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    paddingBottom: Layout.spacing.large,
    backgroundColor: Colors.surface,
  },
  backButton: {
    padding: Layout.spacing.small,
  },
  headerTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  editButton: {
    padding: Layout.spacing.small,
  },
  content: {
    flex: 1,
  },
  imageContainer: {
    height: 200,
    margin: Layout.screenPadding,
    borderRadius: Layout.borderRadius.medium,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  section: {
    margin: Layout.screenPadding,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  form: {
    gap: Layout.spacing.medium,
  },
  infoContainer: {
    gap: Layout.spacing.medium,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  infoLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.textSecondary,
    flex: 1,
  },
  infoValue: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    flex: 2,
    textAlign: 'right',
  },
  statusContainer: {
    flexDirection: 'row',
    gap: Layout.spacing.small,
    flex: 2,
    justifyContent: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
  },
  statusText: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
  },
  actionsContainer: {
    margin: Layout.screenPadding,
    marginTop: Layout.spacing.large,
  },
  actionButtons: {
    gap: Layout.spacing.medium,
  },
  saveButton: {
    backgroundColor: Colors.success,
  },
  cancelButton: {
    borderColor: Colors.textSecondary,
  },
  editActionButton: {
    backgroundColor: Colors.primary,
  },
  deleteButton: {
    borderColor: Colors.error,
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
    marginBottom: Layout.spacing.medium,
    textAlign: 'center',
  },
  errorText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Layout.spacing.large,
  },
  errorButton: {
    backgroundColor: Colors.primary,
  },
}); 