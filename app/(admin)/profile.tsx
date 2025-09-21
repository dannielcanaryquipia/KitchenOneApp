import React, { useState, useEffect } from 'react';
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
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Colors, Layout } from '../../constants';

export default function AdminProfileScreen() {
  const router = useRouter();
  const { user, profile, updateProfile, signOut } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    username: '',
    phone_number: '',
    email: '',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        username: profile.username || '',
        phone_number: profile.phone_number || '',
        email: user?.email || '',
      });
    }
  }, [profile, user]);

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required';
    }

    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    }

    if (formData.phone_number && formData.phone_number.length < 10) {
      newErrors.phone_number = 'Please enter a valid phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);
    try {
      const result = await updateProfile({
        full_name: formData.full_name.trim(),
        username: formData.username.trim(),
        phone_number: formData.phone_number.trim() || undefined,
      });

      if (result.success) {
        Alert.alert('Success', 'Profile updated successfully!');
        setIsEditing(false);
      } else {
        Alert.alert('Error', result.error || 'Failed to update profile');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const updateFormData = (field: string, value: string) => {
    setFormData((prev: typeof formData) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev: { [key: string]: string }) => ({ ...prev, [field]: '' }));
    }
  };

  if (!profile) {
    return <LoadingSpinner fullScreen text="Loading profile..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Avatar */}
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={48} color={Colors.primary} />
          </View>
          <Text style={styles.roleBadge}>Admin</Text>
        </View>

        {/* Profile Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile Information</Text>
          
          {isEditing ? (
            <View style={styles.form}>
              <Input
                label="Full Name"
                value={formData.full_name}
                onChangeText={(text) => updateFormData('full_name', text)}
                placeholder="Enter your full name"
                error={errors.full_name}
                required
              />
              
              <Input
                label="Username"
                value={formData.username}
                onChangeText={(text) => updateFormData('username', text)}
                placeholder="Enter username"
                error={errors.username}
                required
              />
              
              <Input
                label="Phone Number"
                value={formData.phone_number}
                onChangeText={(text) => updateFormData('phone_number', text)}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                error={errors.phone_number}
              />
              
              <Input
                label="Email"
                value={formData.email}
                onChangeText={(text) => updateFormData('email', text)}
                placeholder="Enter email"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={false}
                style={styles.disabledInput}
              />
            </View>
          ) : (
            <View style={styles.infoContainer}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Full Name:</Text>
                <Text style={styles.infoValue}>{profile.full_name || 'Not set'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Username:</Text>
                <Text style={styles.infoValue}>{profile.username || 'Not set'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone Number:</Text>
                <Text style={styles.infoValue}>{profile.phone_number || 'Not set'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email:</Text>
                <Text style={styles.infoValue}>{user?.email || 'Not set'}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Role:</Text>
                <View style={styles.roleContainer}>
                  <View style={[styles.roleBadgeInline, { backgroundColor: Colors.error + '20' }]}>
                    <Text style={[styles.roleTextInline, { color: Colors.error }]}>
                      Admin
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        {/* Account Security */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Security</Text>
          <View style={styles.securityContainer}>
            <View style={styles.securityItem}>
              <Ionicons name="shield-checkmark-outline" size={24} color={Colors.success} />
              <View style={styles.securityInfo}>
                <Text style={styles.securityTitle}>Email Verified</Text>
                <Text style={styles.securitySubtitle}>
                  {profile?.email_verified ? 'Your email is verified' : 'Please verify your email'}
                </Text>
              </View>
            </View>
            
            <View style={styles.securityItem}>
              <Ionicons name="lock-closed-outline" size={24} color={Colors.primary} />
              <View style={styles.securityInfo}>
                <Text style={styles.securityTitle}>Password</Text>
                <Text style={styles.securitySubtitle}>Change your password</Text>
              </View>
              <TouchableOpacity style={styles.securityAction}>
                <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          {isEditing ? (
            <View style={styles.actionButtons}>
              <Button
                title="Save Changes"
                onPress={handleSave}
                loading={saving}
                style={styles.saveButton}
              />
              <Button
                title="Cancel"
                onPress={() => setIsEditing(false)}
                variant="outline"
                style={styles.cancelButton}
              />
            </View>
          ) : (
            <View style={styles.actionButtons}>
              <Button
                title="Edit Profile"
                onPress={() => setIsEditing(true)}
                style={styles.editActionButton}
              />
              <Button
                title="Sign Out"
                onPress={() => {
                  Alert.alert(
                    'Sign Out',
                    'Are you sure you want to sign out?',
                    [
                      {
                        text: 'Cancel',
                        style: 'cancel',
                      },
                      {
                        text: 'Sign Out',
                        style: 'destructive',
                        onPress: () => {
                          // Sign out and redirect to sign in
                          signOut();
                        },
                      },
                    ]
                  );
                }}
                variant="ghost"
              />
            </View>
          )}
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
  avatarContainer: {
    alignItems: 'center',
    paddingVertical: Layout.spacing.large,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Layout.spacing.medium,
  },
  roleBadge: {
    fontSize: Layout.fontSize.small,
    fontWeight: '600',
    color: Colors.error,
    backgroundColor: Colors.error + '20',
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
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
  roleContainer: {
    flex: 2,
    alignItems: 'flex-end',
  },
  roleBadgeInline: {
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
  },
  roleTextInline: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
  },
  disabledInput: {
    opacity: 0.6,
  },
  securityContainer: {
    gap: Layout.spacing.medium,
  },
  securityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Layout.spacing.medium,
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
  },
  securityInfo: {
    flex: 1,
    marginLeft: Layout.spacing.medium,
  },
  securityTitle: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  securitySubtitle: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  securityAction: {
    padding: Layout.spacing.small,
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
  signOutButton: {
    borderColor: Colors.error,
  },
}); 