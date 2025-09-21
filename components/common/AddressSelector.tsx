import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import Button from './Button';
import LoadingSpinner from './LoadingSpinner';
import { Colors, Layout } from '../../constants';
import { useAddresses } from '../../hooks/useAddresses';
import { Address } from '../../lib/types';

interface AddressSelectorProps {
  selectedAddressId?: string;
  onAddressSelect: (address: Address) => void;
  showAddButton?: boolean;
  onAddAddress?: () => void;
}

export default function AddressSelector({
  selectedAddressId,
  onAddressSelect,
  showAddButton = true,
  onAddAddress,
}: AddressSelectorProps) {
  const { addresses, loading, error, getDefaultAddress } = useAddresses();
  const [isModalVisible, setIsModalVisible] = useState(false);

  const selectedAddress = addresses.find(addr => addr.id === selectedAddressId) || getDefaultAddress();

  const handleAddressSelect = (address: Address) => {
    console.log('AddressSelector: Selecting address:', address.id, address.full_address);
    onAddressSelect(address);
    setIsModalVisible(false);
  };

  const handleAddAddress = () => {
    setIsModalVisible(false);
    if (onAddAddress) {
      onAddAddress();
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading addresses..." />;
  }

  if (error) {
    return (
      <Card style={styles.errorCard}>
        <Text style={styles.errorText}>{error}</Text>
      </Card>
    );
  }

  if (addresses.length === 0) {
    return (
      <Card style={styles.emptyCard}>
        <View style={styles.emptyContent}>
          <Ionicons name="location-outline" size={40} color={Colors.textSecondary} />
          <Text style={styles.emptyTitle}>No addresses found</Text>
          <Text style={styles.emptySubtitle}>
            Add a delivery address to continue
          </Text>
          {showAddButton && (
            <Button
              title="Add Address"
              onPress={handleAddAddress}
              style={styles.addButton}
            />
          )}
        </View>
      </Card>
    );
  }

  return (
    <>
      {/* Selected Address Display */}
      {selectedAddress && (
        <Card style={styles.selectedAddressCard}>
          <View style={styles.selectedAddressHeader}>
            <View style={styles.selectedAddressInfo}>
              {selectedAddress.is_default && (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultText}>Default</Text>
                </View>
              )}
              {selectedAddress.label && (
                <Text style={styles.addressLabel}>{selectedAddress.label}</Text>
              )}
            </View>
            <TouchableOpacity
              onPress={() => setIsModalVisible(true)}
              style={styles.changeButton}
            >
              <Text style={styles.changeButtonText}>Change</Text>
            </TouchableOpacity>
          </View>
          
          <Text style={styles.addressText}>{selectedAddress.full_address}</Text>
        </Card>
      )}

      {/* Address Selection Modal */}
      <Modal
        visible={isModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Select Delivery Address</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.modalContent}>
            {addresses.map((address) => (
              <TouchableOpacity
                key={address.id}
                style={[
                  styles.addressOption,
                  selectedAddressId === address.id && styles.selectedAddressOption
                ]}
                onPress={() => handleAddressSelect(address)}
              >
                <View style={styles.addressOptionContent}>
                  <View style={styles.addressOptionHeader}>
                    <View style={styles.addressOptionInfo}>
                      {address.is_default && (
                        <View style={styles.defaultBadgeSmall}>
                          <Text style={styles.defaultTextSmall}>Default</Text>
                        </View>
                      )}
                      {address.label && (
                        <Text style={styles.addressOptionLabel}>{address.label}</Text>
                      )}
                    </View>
                    {selectedAddressId === address.id && (
                      <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
                    )}
                  </View>
                  
                  <Text style={styles.addressOptionText}>{address.full_address}</Text>
                </View>
              </TouchableOpacity>
            ))}

            {showAddButton && (
              <TouchableOpacity
                style={styles.addAddressOption}
                onPress={handleAddAddress}
              >
                <View style={styles.addAddressContent}>
                  <Ionicons name="add-circle-outline" size={24} color={Colors.primary} />
                  <Text style={styles.addAddressText}>Add New Address</Text>
                </View>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  errorCard: {
    marginBottom: Layout.spacing.medium,
  },
  errorText: {
    color: Colors.error,
    textAlign: 'center',
  },
  emptyCard: {
    marginBottom: Layout.spacing.medium,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: Layout.spacing.large,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
  },
  emptySubtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Layout.spacing.large,
  },
  addButton: {
    marginTop: Layout.spacing.medium,
  },
  selectedAddressCard: {
    marginBottom: Layout.spacing.medium,
  },
  selectedAddressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Layout.spacing.small,
  },
  selectedAddressInfo: {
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
  changeButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.primary + '20',
    borderRadius: Layout.borderRadius.small,
  },
  changeButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.primary,
    fontWeight: '600',
  },
  addressText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    lineHeight: 20,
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
  modalContent: {
    flex: 1,
    padding: Layout.screenPadding,
  },
  addressOption: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.medium,
    padding: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
    backgroundColor: Colors.surface,
  },
  selectedAddressOption: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  addressOptionContent: {
    flex: 1,
  },
  addressOptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Layout.spacing.small,
  },
  addressOptionInfo: {
    flex: 1,
  },
  defaultBadgeSmall: {
    backgroundColor: Colors.primary + '20',
    paddingHorizontal: Layout.spacing.xs,
    paddingVertical: 2,
    borderRadius: Layout.borderRadius.small,
    alignSelf: 'flex-start',
    marginBottom: Layout.spacing.xs,
  },
  defaultTextSmall: {
    fontSize: Layout.fontSize.xs,
    color: Colors.primary,
    fontWeight: '600',
  },
  addressOptionLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  addressOptionText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    lineHeight: 20,
  },
  addAddressOption: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    borderRadius: Layout.borderRadius.medium,
    padding: Layout.spacing.medium,
    marginTop: Layout.spacing.medium,
  },
  addAddressContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddressText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.primary,
    fontWeight: '600',
    marginLeft: Layout.spacing.small,
  },
}); 