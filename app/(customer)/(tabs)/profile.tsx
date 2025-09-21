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
import { useAuth } from '../../../hooks/useAuth';
import { useRouter } from 'expo-router';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Strings, Fonts } from '../../../constants';
import { Profile } from '../../../lib/types';

interface EditProfileData {
  full_name: string;
  phone_number: string;
}

export default function ProfileScreen() {
  const { profile, signOut, loading, updateProfile } = useAuth();
  const router = useRouter();
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editData, setEditData] = useState<EditProfileData>({
    full_name: '',
    phone_number: '',
  });
  const [isUpdating, setIsUpdating] = useState(false);

  // Helper function to safely format date
  const formatDate = (dateString: string | undefined): string => {
    if (!dateString) return 'Not available';
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (error) {
      console.warn('Invalid date format:', dateString);
      return 'Invalid date';
    }
  };

  // Helper function to safely render text
  const renderSafeText = (text: string | undefined | null, fallback: string = 'Not provided'): string => {
    if (!text || text.trim() === '') return fallback;
    return text.trim();
  };

  // Safety check for profile data
  if (!profile) {
    return (
      <View style={styles.container}>
        <LoadingSpinner fullScreen text="Loading profile..." />
      </View>
    );
  }

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            const result = await signOut();
            if (result && !result.success) {
              Alert.alert('Error', result.error || 'Failed to sign out');
            }
          }
        }
      ]
    );
  };

  const handleEditProfile = () => {
    setEditData({
      full_name: profile.full_name || '',
      phone_number: profile.phone_number || '',
    });
    setIsEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    setIsUpdating(true);
    try {
      const result = await updateProfile({
        full_name: editData.full_name.trim() || undefined,
        phone_number: editData.phone_number.trim() || undefined,
      });

      if (result.success) {
        Alert.alert('Success', 'Profile updated successfully');
        setIsEditModalVisible(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to update profile');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsUpdating(false);
    }
  };

  const renderProfileItem = (icon: string, label: string, value: string) => (
    <View style={styles.profileItem}>
      <View style={styles.profileItemLeft}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon as any} size={20} color={Colors.primary} />
        </View>
        <Text style={styles.profileLabel}>{label}</Text>
      </View>
      <Text style={styles.profileValue}>{value}</Text>
    </View>
  );

  const renderReadOnlyProfileItem = (icon: string, label: string, value: string) => (
    <View style={styles.profileItem}>
      <View style={styles.profileItemLeft}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon as any} size={20} color={Colors.primary} />
        </View>
        <Text style={styles.profileLabel}>{label}</Text>
      </View>
      <Text style={styles.profileValue}>{value}</Text>
    </View>
  );

  return (
    <>
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
            <Text style={styles.title}>Profile</Text>
          <Text style={styles.subtitle}>Manage your account</Text>
        </View>
      </View>

      {/* Profile Card */}
      <Card style={styles.profileCard}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.userName}>
              {renderSafeText(profile?.full_name || profile?.username, 'User')}
          </Text>
          <Text style={styles.userRole}>
            {profile?.role === 'customer' ? 'Customer' : 
             profile?.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'User'}
          </Text>
        </View>
      </Card>

      {/* Profile Information */}
      <Card style={styles.infoCard}>
          <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Account Information</Text>
            <TouchableOpacity onPress={handleEditProfile} style={styles.editSectionButton}>
              <Ionicons name="pencil" size={20} color={Colors.primary} />
            </TouchableOpacity>
          </View>
          
          {renderProfileItem('person', 'Full Name', renderSafeText(profile?.full_name))}
          {renderReadOnlyProfileItem('mail', 'Email', renderSafeText(profile?.username))}
          {renderProfileItem('call', 'Phone Number', renderSafeText(profile?.phone_number))}
          {renderReadOnlyProfileItem('calendar', 'Member Since', formatDate(profile?.created_at))}
      </Card>

      {/* Account Actions */}
      <Card style={styles.actionsCard}>
        <Text style={styles.sectionTitle}>Account Actions</Text>
          
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => router.push('/profile/addresses')}
          >
            <View style={styles.actionItemLeft}>
              <View style={[styles.iconContainer, { backgroundColor: Colors.primary + '20' }]}>
                <Ionicons name="location" size={20} color={Colors.primary} />
              </View>
              <Text style={styles.actionLabel}>Manage Addresses</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.actionItem}
          onPress={() => router.push('/(customer)/profile/settings')}
        >
          <View style={styles.actionItemLeft}>
            <View style={[styles.iconContainer, { backgroundColor: Colors.primary + '20' }]}>
              <Ionicons name="settings" size={20} color={Colors.primary} />
            </View>
            <Text style={styles.actionLabel}>Settings</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionItem}
          onPress={() => router.push('/(customer)/profile/help-support')}
        >
          <View style={styles.actionItemLeft}>
            <View style={[styles.iconContainer, { backgroundColor: Colors.secondary + '20' }]}>
              <Ionicons name="help-circle" size={20} color={Colors.secondary} />
            </View>
            <Text style={styles.actionLabel}>Help & Support</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionItemLeft}>
            <View style={[styles.iconContainer, { backgroundColor: Colors.warning + '20' }]}>
              <Ionicons name="information-circle" size={20} color={Colors.warning} />
            </View>
            <Text style={styles.actionLabel}>About</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>
      </Card>

      {/* Sign Out Button */}
      <View style={styles.signOutContainer}>
        <Button
          title="Sign Out"
          onPress={handleSignOut}
          loading={loading}
          variant="ghost"
          fullWidth
        />
      </View>

      {/* Bottom spacing */}
      <View style={styles.bottomSpacing} />
    </ScrollView>

      {/* Edit Profile Modal */}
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
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={handleSaveProfile} disabled={isUpdating}>
              <Text style={[styles.saveButton, isUpdating && styles.saveButtonDisabled]}>
                {isUpdating ? 'Saving...' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={editData.full_name}
                onChangeText={(text) => setEditData(prev => ({ ...prev, full_name: text }))}
                placeholder="Enter full name"
                placeholderTextColor={Colors.textTertiary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={editData.phone_number}
                onChangeText={(text) => setEditData(prev => ({ ...prev, phone_number: text }))}
                placeholder="Enter phone number"
                placeholderTextColor={Colors.textTertiary}
                keyboardType="phone-pad"
              />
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
  header: {
    padding: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Layout.spacing.medium,
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: Layout.fontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  subtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  profileCard: {
    margin: Layout.screenPadding,
    padding: Layout.spacing.large,
  },
  avatarContainer: {
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.medium,
  },
  userName: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  userRole: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  infoCard: {
    margin: Layout.screenPadding,
    marginTop: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.large,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  editSectionButton: {
    padding: Layout.spacing.small,
  },
  profileItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  profileItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Layout.spacing.medium,
  },
  profileLabel: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontWeight: '500',
  },
  profileValue: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  actionsCard: {
    margin: Layout.screenPadding,
    marginTop: 0,
  },
  actionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  actionItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionLabel: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontWeight: '500',
  },
  signOutContainer: {
    margin: Layout.screenPadding,
    marginTop: Layout.spacing.large,
  },
  signOutButton: {
    borderColor: Colors.error,
  },
  bottomSpacing: {
    height: 100,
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
}); 