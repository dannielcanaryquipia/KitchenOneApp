import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../../constants';
import { useAddresses } from '../../../hooks/useAddresses';
import { Address, AddressForm } from '../../../lib/types';

interface EditAddressData {
  label: string;
  full_address: string;
  is_default: boolean;
}

export default function AddressesScreen() {
  const router = useRouter();
  const { 
    addresses, 
    loading, 
    error, 
    addAddress, 
    updateAddress, 
    deleteAddress, 
    setDefaultAddress 
  } = useAddresses();
  
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressData, setAddressData] = useState<EditAddressData>({
    label: '',
    full_address: '',
    is_default: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddAddress = () => {
    setAddressData({
      label: '',
      full_address: '',
      is_default: addresses.length === 0, // First address is default
    });
    setIsAddModalVisible(true);
  };

  const handleEditAddress = (address: Address) => {
    setEditingAddress(address);
    setAddressData({
      label: address.label || '',
      full_address: address.full_address,
      is_default: address.is_default,
    });
    setIsEditModalVisible(true);
  };

  const handleSaveAddress = async () => {
    if (!addressData.full_address.trim()) {
      Alert.alert('Error', 'Address is required');
      return;
    }

    setIsSubmitting(true);
    try {
      let success = false;
      
      if (isEditModalVisible && editingAddress) {
        success = await updateAddress(editingAddress.id, addressData);
      } else {
        success = await addAddress(addressData);
      }

      if (success) {
        Alert.alert(
          'Success', 
          `Address ${isEditModalVisible ? 'updated' : 'added'} successfully`
        );
        setIsAddModalVisible(false);
        setIsEditModalVisible(false);
        setEditingAddress(null);
      } else {
        Alert.alert('Error', 'Failed to save address');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAddress = (address: Address) => {
    Alert.alert(
      'Delete Address',
      'Are you sure you want to delete this address?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            const success = await deleteAddress(address.id);
            if (success) {
              Alert.alert('Success', 'Address deleted successfully');
            } else {
              Alert.alert('Error', 'Failed to delete address');
            }
          }
        }
      ]
    );
  };

  const handleSetDefault = async (address: Address) => {
    const success = await setDefaultAddress(address.id);
    if (success) {
      Alert.alert('Success', 'Default address updated');
    } else {
      Alert.alert('Error', 'Failed to set default address');
    }
  };

  const renderAddressItem = (address: Address) => (
    <Card key={address.id} style={styles.addressCard}>
      <View style={styles.addressHeader}>
        <View style={styles.addressInfo}>
          {address.is_default && (
            <View style={styles.defaultBadge}>
              <Text style={styles.defaultText}>Default</Text>
            </View>
          )}
          {address.label && (
            <Text style={styles.addressLabel}>{address.label}</Text>
          )}
        </View>
        <View style={styles.addressActions}>
          {!address.is_default && (
            <TouchableOpacity
              onPress={() => handleSetDefault(address)}
              style={styles.actionButton}
            >
              <Ionicons name="star-outline" size={20} color={Colors.primary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => handleEditAddress(address)}
            style={styles.actionButton}
          >
            <Ionicons name="pencil" size={20} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDeleteAddress(address)}
            style={styles.actionButton}
          >
            <Ionicons name="trash" size={20} color={Colors.error} />
          </TouchableOpacity>
        </View>
      </View>
      
      <Text style={styles.addressText}>{address.full_address}</Text>
      
      <Text style={styles.addressDate}>
        Added {new Date(address.created_at).toLocaleDateString()}
      </Text>
    </Card>
  );

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading addresses..." />;
  }

  return (
    <>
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

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {error && (
            <Card style={styles.errorCard}>
              <Text style={styles.errorText}>{error}</Text>
            </Card>
          )}

          {addresses.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="location-outline" size={80} color={Colors.textSecondary} />
              <Text style={styles.emptyTitle}>No addresses yet</Text>
              <Text style={styles.emptySubtitle}>
                Add your first delivery address to get started
              </Text>
            </View>
          ) : (
            <View style={styles.addressesList}>
              {addresses.map(renderAddressItem)}
            </View>
          )}
        </ScrollView>

        {/* Add Address Button */}
        <View style={styles.addButtonContainer}>
          <Button
            title="Add New Address"
            onPress={handleAddAddress}
            fullWidth
            style={styles.addButton}
          />
        </View>
      </View>

      {/* Add Address Modal */}
      <Modal
        visible={isAddModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setIsAddModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Add New Address</Text>
            <TouchableOpacity onPress={handleSaveAddress} disabled={isSubmitting}>
              <Text style={[styles.saveButton, isSubmitting && styles.saveButtonDisabled]}>
                {isSubmitting ? 'Saving...' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Label (Optional)</Text>
              <TextInput
                style={styles.input}
                value={addressData.label}
                onChangeText={(text) => setAddressData(prev => ({ ...prev, label: text }))}
                placeholder="e.g., Home, Office, etc."
                placeholderTextColor={Colors.textTertiary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Address *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={addressData.full_address}
                onChangeText={(text) => setAddressData(prev => ({ ...prev, full_address: text }))}
                placeholder="Enter your complete address"
                placeholderTextColor={Colors.textTertiary}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.checkboxContainer}>
              <TouchableOpacity
                style={styles.checkbox}
                onPress={() => setAddressData(prev => ({ ...prev, is_default: !prev.is_default }))}
              >
                <Ionicons 
                  name={addressData.is_default ? "checkbox" : "square-outline"} 
                  size={24} 
                  color={addressData.is_default ? Colors.primary : Colors.textSecondary} 
                />
              </TouchableOpacity>
              <Text style={styles.checkboxLabel}>Set as default address</Text>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Edit Address Modal */}
      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setIsEditModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Address</Text>
            <TouchableOpacity onPress={handleSaveAddress} disabled={isSubmitting}>
              <Text style={[styles.saveButton, isSubmitting && styles.saveButtonDisabled]}>
                {isSubmitting ? 'Saving...' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Label (Optional)</Text>
              <TextInput
                style={styles.input}
                value={addressData.label}
                onChangeText={(text) => setAddressData(prev => ({ ...prev, label: text }))}
                placeholder="e.g., Home, Office, etc."
                placeholderTextColor={Colors.textTertiary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Address *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={addressData.full_address}
                onChangeText={(text) => setAddressData(prev => ({ ...prev, full_address: text }))}
                placeholder="Enter your complete address"
                placeholderTextColor={Colors.textTertiary}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.checkboxContainer}>
              <TouchableOpacity
                style={styles.checkbox}
                onPress={() => setAddressData(prev => ({ ...prev, is_default: !prev.is_default }))}
              >
                <Ionicons 
                  name={addressData.is_default ? "checkbox" : "square-outline"} 
                  size={24} 
                  color={addressData.is_default ? Colors.primary : Colors.textSecondary} 
                />
              </TouchableOpacity>
              <Text style={styles.checkboxLabel}>Set as default address</Text>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  backButtonContainer: {
    position: 'absolute',
    top: Layout.screenPadding + 20,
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
    padding: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 80, // Account for back button
  },
  errorCard: {
    marginBottom: Layout.spacing.medium,
  },
  errorText: {
    color: Colors.error,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Layout.spacing.xl,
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
  },
  addressesList: {
    marginBottom: Layout.spacing.large,
  },
  addressCard: {
    marginBottom: Layout.spacing.medium,
  },
  addressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Layout.spacing.small,
  },
  addressInfo: {
    flex: 1,
  },
  defaultBadge: {
    backgroundColor: Colors.primary + '20',
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
    alignSelf: 'flex-start',
    marginBottom: Layout.spacing.xs,
  },
  defaultText: {
    fontSize: Layout.fontSize.small,
    color: Colors.primary,
    fontWeight: '600',
  },
  addressLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  addressActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: Layout.spacing.xs,
    marginLeft: Layout.spacing.small,
  },
  addressText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    marginBottom: Layout.spacing.small,
    lineHeight: 20,
  },
  addressDate: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  addButtonContainer: {
    padding: Layout.screenPadding,
    paddingTop: 0,
  },
  addButton: {
    marginBottom: Layout.spacing.large,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  modalTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  saveButton: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
  },
  saveButtonDisabled: {
    color: Colors.textTertiary,
  },
  modalContent: {
    flex: 1,
    padding: Layout.screenPadding,
  },
  inputGroup: {
    marginBottom: Layout.spacing.large,
  },
  inputLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Layout.spacing.small,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.medium,
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.medium,
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    backgroundColor: Colors.surface,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Layout.spacing.large,
  },
  checkbox: {
    marginRight: Layout.spacing.small,
  },
  checkboxLabel: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
  },
}); 