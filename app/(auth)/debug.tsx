import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { Colors, Layout } from '../../constants';
import { assignAdminRole, isUserAdmin } from '../../lib/utils';

export default function DebugScreen() {
  const { user, profile, signOut } = useAuth();
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAssignAdmin = async () => {
    if (!userId.trim()) {
      Alert.alert('Error', 'Please enter a user ID');
      return;
    }

    setLoading(true);
    try {
      const result = await assignAdminRole(userId.trim());
      if (result.success) {
        Alert.alert('Success', 'Admin role assigned successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to assign admin role');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckAdmin = async () => {
    if (!userId.trim()) {
      Alert.alert('Error', 'Please enter a user ID');
      return;
    }

    setLoading(true);
    try {
      const isAdmin = await isUserAdmin(userId.trim());
      Alert.alert('Result', isAdmin ? 'User is admin' : 'User is not admin');
    } catch (error) {
      Alert.alert('Error', 'Failed to check admin status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Debug Panel</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current User</Text>
        <Text style={styles.info}>User ID: {user?.id || 'Not logged in'}</Text>
        <Text style={styles.info}>Email: {user?.email || 'N/A'}</Text>
        <Text style={styles.info}>Role: {profile?.role || 'N/A'}</Text>
        <Text style={styles.info}>Full Name: {profile?.full_name || 'N/A'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Admin Role Assignment</Text>
        <Input
          label="User ID"
          value={userId}
          onChangeText={setUserId}
          placeholder="Enter user ID to assign admin role"
        />
        <Button
          title="Assign Admin Role"
          onPress={handleAssignAdmin}
          loading={loading}
          style={styles.button}
        />
        <Button
          title="Check Admin Status"
          onPress={handleCheckAdmin}
          loading={loading}
          variant="outline"
          style={styles.button}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Actions</Text>
        <Button
          title="Sign Out"
          onPress={signOut}
          variant="outline"
          style={styles.button}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Layout.screenPadding,
  },
  title: {
    fontSize: Layout.fontSize.xxl,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Layout.spacing.large,
  },
  section: {
    marginBottom: Layout.spacing.large,
    padding: Layout.spacing.medium,
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.medium,
  },
  info: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.small,
  },
  button: {
    marginTop: Layout.spacing.medium,
  },
}); 