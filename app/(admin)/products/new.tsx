import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCategories } from '../../../hooks/useProducts';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout } from '../../../constants';

export default function CreateProductScreen() {
  const router = useRouter();
  const { categories, loading: categoriesLoading } = useCategories();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    base_price: '',
    image_url: '',
    category_id: '',
    preparation_time_minutes: '',
    is_available: true,
    is_recommended: false,
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Product description is required';
    }

    if (!formData.base_price.trim()) {
      newErrors.base_price = 'Base price is required';
    } else if (isNaN(Number(formData.base_price)) || Number(formData.base_price) <= 0) {
      newErrors.base_price = 'Please enter a valid price';
    }

    if (!formData.category_id) {
      newErrors.category_id = 'Please select a category';
    }

    if (formData.preparation_time_minutes && (isNaN(Number(formData.preparation_time_minutes)) || Number(formData.preparation_time_minutes) <= 0)) {
      newErrors.preparation_time_minutes = 'Please enter a valid preparation time';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);
    try {
      // Here you would implement the actual create logic
      // For now, we'll just show a success message
      Alert.alert(
        'Success',
        'Product created successfully!',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create product');
    } finally {
      setSaving(false);
    }
  };

  const updateFormData = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  if (categoriesLoading) {
    return <LoadingSpinner fullScreen text="Loading categories..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create New Product</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.formContainer}>
          <Text style={styles.sectionTitle}>Product Information</Text>

          <Input
            label="Product Name"
            value={formData.name}
            onChangeText={(text) => updateFormData('name', text)}
            placeholder="Enter product name"
            error={errors.name}
            required
          />

          <Input
            label="Description"
            value={formData.description}
            onChangeText={(text) => updateFormData('description', text)}
            placeholder="Enter product description"
            multiline
            numberOfLines={3}
            error={errors.description}
            required
          />

          <Input
            label="Base Price"
            value={formData.base_price}
            onChangeText={(text) => updateFormData('base_price', text)}
            placeholder="0.00"
            keyboardType="numeric"
            error={errors.base_price}
            required
          />

          <Input
            label="Preparation Time (minutes)"
            value={formData.preparation_time_minutes}
            onChangeText={(text) => updateFormData('preparation_time_minutes', text)}
            placeholder="30"
            keyboardType="numeric"
            error={errors.preparation_time_minutes}
          />

          <Input
            label="Image URL"
            value={formData.image_url}
            onChangeText={(text) => updateFormData('image_url', text)}
            placeholder="Enter image URL (optional)"
          />

          {/* Category Selection */}
          <View style={styles.categoryContainer}>
            <Text style={styles.inputLabel}>Category *</Text>
            <View style={styles.categorySelector}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryOption,
                    formData.category_id === category.id && styles.categoryOptionSelected,
                  ]}
                  onPress={() => updateFormData('category_id', category.id)}
                >
                  <Text
                    style={[
                      styles.categoryOptionText,
                      formData.category_id === category.id && styles.categoryOptionTextSelected,
                    ]}
                  >
                    {category.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.category_id && (
              <Text style={styles.errorText}>{errors.category_id}</Text>
            )}
          </View>

          {/* Toggle Switches */}
          <View style={styles.toggleContainer}>
            <View style={styles.toggleRow}>
              <View style={styles.toggleLabel}>
                <Text style={styles.toggleText}>Available for Order</Text>
                <Text style={styles.toggleDescription}>
                  Make this product available for customers to order
                </Text>
              </View>
              <Switch
                value={formData.is_available}
                onValueChange={(value) => updateFormData('is_available', value)}
                trackColor={{ false: Colors.textSecondary + '40', true: Colors.success + '40' }}
                thumbColor={formData.is_available ? Colors.success : Colors.textSecondary}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleLabel}>
                <Text style={styles.toggleText}>Recommended Product</Text>
                <Text style={styles.toggleDescription}>
                  Show this product in the recommended section
                </Text>
              </View>
              <Switch
                value={formData.is_recommended}
                onValueChange={(value) => updateFormData('is_recommended', value)}
                trackColor={{ false: Colors.textSecondary + '40', true: Colors.primary + '40' }}
                thumbColor={formData.is_recommended ? Colors.primary : Colors.textSecondary}
              />
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <Button
            title="Create Product"
            onPress={handleSave}
            loading={saving}
            style={styles.saveButton}
          />
          <Button
            title="Cancel"
            onPress={() => router.back()}
            variant="outline"
            style={styles.cancelButton}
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
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  formContainer: {
    padding: Layout.screenPadding,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.large,
  },
  categoryContainer: {
    marginBottom: Layout.spacing.large,
  },
  inputLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Layout.spacing.small,
  },
  categorySelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.small,
  },
  categoryOption: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    borderRadius: Layout.borderRadius.medium,
    borderWidth: 1,
    borderColor: Colors.textSecondary + '40',
    backgroundColor: Colors.surface,
  },
  categoryOptionSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryOptionText: {
    fontSize: Layout.fontSize.small,
    color: Colors.text,
  },
  categoryOptionTextSelected: {
    color: Colors.white,
    fontWeight: '500',
  },
  errorText: {
    fontSize: Layout.fontSize.small,
    color: Colors.error,
    marginTop: Layout.spacing.xs,
  },
  toggleContainer: {
    marginTop: Layout.spacing.large,
    gap: Layout.spacing.large,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Layout.spacing.small,
  },
  toggleLabel: {
    flex: 1,
    marginRight: Layout.spacing.medium,
  },
  toggleText: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  toggleDescription: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  actionsContainer: {
    padding: Layout.screenPadding,
    gap: Layout.spacing.medium,
  },
  saveButton: {
    backgroundColor: Colors.success,
  },
  cancelButton: {
    borderColor: Colors.textSecondary,
  },
}); 