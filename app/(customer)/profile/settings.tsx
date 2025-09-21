import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../../constants';
import { useAuth } from '../../../hooks/useAuth';

interface SettingsState {
  pushNotifications: boolean;
  emailNotifications: boolean;
  orderUpdates: boolean;
  promotions: boolean;
  darkMode: boolean;
  language: string;
  autoLocation: boolean;
}

export default function SettingsScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<SettingsState>({
    pushNotifications: true,
    emailNotifications: true,
    orderUpdates: true,
    promotions: false,
    darkMode: false,
    language: 'English',
    autoLocation: true,
  });

  const handleToggleSetting = (key: keyof SettingsState) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleLanguageChange = () => {
    Alert.alert(
      'Language',
      'Select your preferred language',
      [
        { text: 'English', onPress: () => setSettings(prev => ({ ...prev, language: 'English' })) },
        { text: 'Filipino', onPress: () => setSettings(prev => ({ ...prev, language: 'Filipino' })) },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const handleSaveSettings = async () => {
    setLoading(true);
    try {
      // TODO: Implement settings save to backend
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
      Alert.alert('Success', 'Settings saved successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const renderSettingItem = (
    icon: string,
    title: string,
    subtitle: string,
    type: 'toggle' | 'select' | 'action',
    value?: boolean | string,
    onPress?: () => void
  ) => (
    <View style={styles.settingItem}>
      <View style={styles.settingItemLeft}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon as any} size={20} color={Colors.primary} />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          <Text style={styles.settingSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.settingItemRight}>
        {type === 'toggle' && (
          <Switch
            value={value as boolean}
            onValueChange={onPress}
            trackColor={{ false: Colors.border, true: Colors.primary + '40' }}
            thumbColor={value ? Colors.primary : Colors.textTertiary}
          />
        )}
        {type === 'select' && (
          <TouchableOpacity style={styles.selectButton} onPress={onPress}>
            <Text style={styles.selectText}>{value}</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
        {type === 'action' && (
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        )}
      </View>
    </View>
  );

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
        <View style={styles.headerContent}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Customize your experience</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Notifications Section */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          {renderSettingItem(
            'notifications',
            'Push Notifications',
            'Receive notifications on your device',
            'toggle',
            settings.pushNotifications,
            () => handleToggleSetting('pushNotifications')
          )}
          {renderSettingItem(
            'mail',
            'Email Notifications',
            'Receive updates via email',
            'toggle',
            settings.emailNotifications,
            () => handleToggleSetting('emailNotifications')
          )}
          {renderSettingItem(
            'restaurant',
            'Order Updates',
            'Get notified about order status changes',
            'toggle',
            settings.orderUpdates,
            () => handleToggleSetting('orderUpdates')
          )}
          {renderSettingItem(
            'megaphone',
            'Promotions & Offers',
            'Receive special offers and discounts',
            'toggle',
            settings.promotions,
            () => handleToggleSetting('promotions')
          )}
        </Card>

        {/* App Settings Section */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          {renderSettingItem(
            'moon',
            'Dark Mode',
            'Switch to dark theme',
            'toggle',
            settings.darkMode,
            () => handleToggleSetting('darkMode')
          )}
          {renderSettingItem(
            'language',
            'Language',
            'Choose your preferred language',
            'select',
            settings.language,
            handleLanguageChange
          )}
          {renderSettingItem(
            'location',
            'Auto Location',
            'Automatically detect your location',
            'toggle',
            settings.autoLocation,
            () => handleToggleSetting('autoLocation')
          )}
        </Card>

        {/* Account Section */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          {renderSettingItem(
            'shield-checkmark',
            'Privacy Policy',
            'Read our privacy policy',
            'action',
            undefined,
            () => Alert.alert('Privacy Policy', 'This will open our privacy policy')
          )}
          {renderSettingItem(
            'document-text',
            'Terms of Service',
            'Read our terms of service',
            'action',
            undefined,
            () => Alert.alert('Terms of Service', 'This will open our terms of service')
          )}
          {renderSettingItem(
            'trash',
            'Delete Account',
            'Permanently delete your account',
            'action',
            undefined,
            () => Alert.alert(
              'Delete Account',
              'Are you sure you want to delete your account? This action cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive' }
              ]
            )
          )}
        </Card>

        {/* Save Button */}
        <View style={styles.saveContainer}>
          <Button
            title={loading ? 'Saving...' : 'Save Settings'}
            onPress={handleSaveSettings}
            loading={loading}
            fullWidth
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
  content: {
    flex: 1,
  },
  section: {
    margin: Layout.screenPadding,
    marginTop: 0,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Layout.spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  settingItemLeft: {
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
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  settingSubtitle: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
  },
  settingItemRight: {
    alignItems: 'center',
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
  },
  selectText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    marginRight: Layout.spacing.small,
  },
  saveContainer: {
    margin: Layout.screenPadding,
    marginTop: Layout.spacing.large,
  },
}); 