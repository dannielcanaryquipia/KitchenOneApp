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
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Colors, Layout, Fonts } from '../../constants';
import { formatDate } from '../../lib/utils';

export default function DeliveryProfileScreen() {
  const { profile, updateProfile, signOutDeliveryStaff } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: profile?.full_name || '',
    phone_number: profile?.phone_number || '',
    username: profile?.username || '',
  });

  const handleUpdateProfile = async () => {
    try {
      setLoading(true);
      
      const result = await updateProfile(formData);
      
      if (result.success) {
        Alert.alert('Success', 'Profile updated successfully!');
        setIsEditing(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to update profile');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out? You will be marked as unavailable for deliveries.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              // Show loading state
              Alert.alert('Signing Out', 'Please wait while we sign you out...');
              
              // Sign out from authentication
              const result = await signOutDeliveryStaff();
              
              if (result.success) {
                Alert.alert(
                  'Signed Out Successfully',
                  'You have been signed out and marked as unavailable for deliveries.',
                  [
                    {
                      text: 'OK',
                      onPress: () => {
                        // The auth state change will automatically redirect to auth screen
                        console.log('Delivery staff signed out successfully');
                      }
                    }
                  ]
                );
              } else {
                Alert.alert('Error', result.error || 'Failed to sign out. Please try again.');
              }
            } catch (error) {
              console.error('Sign out error:', error);
              Alert.alert('Error', 'An unexpected error occurred. Please try again.');
            }
          },
        },
      ]
    );
  };

  const getStatusColor = () => {
    return Colors.success; // Always green for delivery staff
  };

  const getStatusText = () => {
    return 'Available for Delivery';
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity 
          style={styles.editButton}
          onPress={() => setIsEditing(!isEditing)}
        >
          <Ionicons 
            name={isEditing ? "close" : "create-outline"} 
            size={24} 
            color={Colors.primary} 
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {/* Profile Card */}
        <Card style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <View style={styles.avatarContainer}>
              <Ionicons name="person-circle" size={80} color={Colors.primary} />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {profile?.full_name || 'Delivery Staff'}
              </Text>
              <Text style={styles.profileRole}>Delivery Staff</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor() + '20' }]}>
                <Text style={[styles.statusText, { color: getStatusColor() }]}>
                  {getStatusText()}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Profile Details */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          
          {isEditing ? (
            <View style={styles.editForm}>
              <Input
                label="Full Name"
                value={formData.full_name}
                onChangeText={(text) => setFormData(prev => ({ ...prev, full_name: text }))}
                placeholder="Enter your full name"
              />
              
              <Input
                label="Phone Number"
                value={formData.phone_number}
                onChangeText={(text) => setFormData(prev => ({ ...prev, phone_number: text }))}
                placeholder="Enter your phone number"
                keyboardType="phone-pad"
              />
              
              <Input
                label="Username"
                value={formData.username}
                onChangeText={(text) => setFormData(prev => ({ ...prev, username: text }))}
                placeholder="Enter your username"
              />
              
              <View style={styles.editActions}>
                <Button
                  title="Cancel"
                  onPress={() => {
                    setIsEditing(false);
                    setFormData({
                      full_name: profile?.full_name || '',
                      phone_number: profile?.phone_number || '',
                      username: profile?.username || '',
                    });
                  }}
                  variant="outline"
                  style={styles.cancelButton}
                />
                <Button
                  title={loading ? "Saving..." : "Save Changes"}
                  onPress={handleUpdateProfile}
                  disabled={loading}
                  style={styles.saveButton}
                />
              </View>
            </View>
          ) : (
            <View style={styles.profileDetails}>
              <View style={styles.detailRow}>
                <Ionicons name="person-outline" size={20} color={Colors.textSecondary} />
                <Text style={styles.detailLabel}>Full Name:</Text>
                <Text style={styles.detailValue}>
                  {profile?.full_name || 'Not set'}
                </Text>
              </View>
              
              <View style={styles.detailRow}>
                <Ionicons name="call-outline" size={20} color={Colors.textSecondary} />
                <Text style={styles.detailLabel}>Phone:</Text>
                <Text style={styles.detailValue}>
                  {profile?.phone_number || 'Not set'}
                </Text>
              </View>
              
              <View style={styles.detailRow}>
                <Ionicons name="at-outline" size={20} color={Colors.textSecondary} />
                <Text style={styles.detailLabel}>Username:</Text>
                <Text style={styles.detailValue}>
                  {profile?.username || 'Not set'}
                </Text>
              </View>
              
              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={20} color={Colors.textSecondary} />
                <Text style={styles.detailLabel}>Joined:</Text>
                <Text style={styles.detailValue}>
                  {profile?.created_at ? formatDate(profile.created_at) : 'Unknown'}
                </Text>
              </View>
            </View>
          )}
        </Card>

        {/* Delivery Statistics */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Statistics</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Today's Deliveries</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>This Week</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>0</Text>
              <Text style={styles.statLabel}>Total Deliveries</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>₱0</Text>
              <Text style={styles.statLabel}>Total Earnings</Text>
            </View>
          </View>
        </Card>

        {/* Account Actions */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Account Actions</Text>
          
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => router.push('/(delivery)/settings')}
          >
            <Ionicons name="settings-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.actionText}>Settings</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => router.push('/(delivery)/help-support')}
          >
            <Ionicons name="help-circle-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.actionText}>Help & Support</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => router.push('/(delivery)/terms-privacy')}
          >
            <Ionicons name="document-text-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.actionText}>Terms & Privacy</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.actionItem, styles.signOutItem]}
            onPress={handleSignOut}
          >
            <Ionicons name="log-out-outline" size={20} color={Colors.error} />
            <Text style={[styles.actionText, styles.signOutText]}>Sign Out</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.error} />
          </TouchableOpacity>
        </Card>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    paddingBottom: Layout.spacing.medium,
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
  profileCard: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
  },
  avatarContainer: {
    marginRight: Layout.spacing.medium,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  profileRole: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.small,
  },
  statusBadge: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
  },
  section: {
    marginHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  profileDetails: {
    gap: Layout.spacing.medium,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.spacing.small,
  },
  detailLabel: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    fontWeight: '500',
    minWidth: 80,
  },
  detailValue: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    flex: 1,
  },
  editForm: {
    gap: Layout.spacing.medium,
  },
  editActions: {
    flexDirection: 'row',
    gap: Layout.spacing.small,
    marginTop: Layout.spacing.medium,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Layout.spacing.medium,
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
  },
  statNumber: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: Layout.spacing.xs,
  },
  statLabel: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  actionText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    flex: 1,
    marginLeft: Layout.spacing.small,
  },
  signOutItem: {
    borderBottomWidth: 0,
  },
  signOutText: {
    color: Colors.error,
  },
}); 