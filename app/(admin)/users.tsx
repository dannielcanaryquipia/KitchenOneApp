import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Colors, Layout } from '../../constants';
import { formatDate, getUserRoleDisplayName } from '../../lib/utils';

interface User {
  id: string;
  email: string;
  full_name: string;
  username: string;
  role: string;
  created_at: string;
  last_sign_in_at?: string;
}

export default function UserManagementScreen() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');

  const loadUsers = async () => {
    try {
      setLoading(true);
      
      console.log('Loading users...');
      
      // First, let's test a simple query to see if profiles exist
      const { data: testData, error: testError } = await supabase
        .from('profiles')
        .select('id, full_name, username, role')
        .limit(5);
      
      console.log('Test query result:', testData?.length || 0, 'users');
      if (testError) {
        console.error('Test query error:', testError);
      }
      
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          full_name,
          username,
          role,
          created_at,
          last_login,
          phone_number
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading users:', error);
        Alert.alert('Error', 'Failed to load users');
        return;
      }

      console.log('Users loaded:', data?.length || 0);
      data?.forEach(user => {
        console.log('User:', user.id, user.full_name, user.username);
      });

      // Transform the data to match the expected format
      const transformedUsers = (data || []).map(user => ({
        id: user.id,
        email: '', // We'll need to fetch this separately if needed
        full_name: user.full_name || '',
        username: user.username || '',
        role: user.role || 'customer',
        created_at: user.created_at,
        last_sign_in_at: user.last_login
      }));

      setUsers(transformedUsers);
    } catch (error) {
      console.error('Error in loadUsers:', error);
      Alert.alert('Error', 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUsers();
    setRefreshing(false);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) {
        console.error('Error updating user role:', error);
        Alert.alert('Error', 'Failed to update user role');
        return;
      }

      Alert.alert('Success', 'User role updated successfully!');
      loadUsers(); // Refresh the list
    } catch (error) {
      console.error('Error in handleRoleChange:', error);
      Alert.alert('Error', 'Failed to update user role');
    }
  };

  const handleDeleteUser = (user: User) => {
    if (user.id === currentUser?.id) {
      Alert.alert('Error', 'You cannot delete your own account');
      return;
    }

    Alert.alert(
      'Delete User',
      `Are you sure you want to delete ${user.full_name || user.email}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('profiles')
                .delete()
                .eq('id', user.id);

              if (error) {
                console.error('Error deleting user:', error);
                Alert.alert('Error', 'Failed to delete user');
                return;
              }

              Alert.alert('Success', 'User deleted successfully!');
              loadUsers(); // Refresh the list
            } catch (error) {
              console.error('Error in handleDeleteUser:', error);
              Alert.alert('Error', 'Failed to delete user');
            }
          },
        },
      ]
    );
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Filter users based on search query and role filter
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.username?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    
    return matchesSearch && matchesRole;
  });

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return Colors.error;
      case 'customer':
        return Colors.primary;
      case 'delivery_staff':
        return Colors.warning;
      default:
        return Colors.textSecondary;
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading users..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>User Management</Text>
          <Text style={styles.subtitle}>
            Manage {users.length} users in your system
          </Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
          <Ionicons name="refresh" size={24} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Search and Filters */}
        <View style={styles.filtersContainer}>
          <Input
            label="Search Users"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by name, email, or username"
            leftIcon="search"
          />
          
          <View style={styles.roleFilterContainer}>
            <Text style={styles.filterLabel}>Filter by Role:</Text>
            <View style={styles.roleFilterButtons}>
              {['all', 'customer', 'admin', 'delivery_staff'].map((role) => (
                <TouchableOpacity
                  key={role}
                  style={[
                    styles.roleFilterButton,
                    filterRole === role && styles.roleFilterButtonActive,
                  ]}
                  onPress={() => setFilterRole(role)}
                >
                  <Text
                    style={[
                      styles.roleFilterText,
                      filterRole === role && styles.roleFilterTextActive,
                    ]}
                  >
                    {role === 'all' ? 'All' : getUserRoleDisplayName(role)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Users List */}
        <View style={styles.usersContainer}>
          {filteredUsers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={64} color={Colors.textSecondary} />
              <Text style={styles.emptyTitle}>No Users Found</Text>
              <Text style={styles.emptyText}>
                {searchQuery || filterRole !== 'all' 
                  ? 'Try adjusting your search or filters'
                  : 'No users have been registered yet'
                }
              </Text>
            </View>
          ) : (
            filteredUsers.map((user) => (
              <View key={user.id} style={styles.userCard}>
                <View style={styles.userInfo}>
                  <View style={styles.userHeader}>
                    <Text style={styles.userName}>
                      {user.full_name || user.username || 'Unknown User'}
                    </Text>
                    <View style={[styles.roleBadge, { backgroundColor: getRoleColor(user.role) + '20' }]}>
                      <Text style={[styles.roleText, { color: getRoleColor(user.role) }]}>
                        {getUserRoleDisplayName(user.role)}
                      </Text>
                    </View>
                  </View>
                  
                  <Text style={styles.userEmail}>{user.email}</Text>
                  
                  <View style={styles.userDetails}>
                    <Text style={styles.userDetail}>
                      Username: {user.username || 'N/A'}
                    </Text>
                    <Text style={styles.userDetail}>
                      Joined: {formatDate(user.created_at)}
                    </Text>
                    {user.last_sign_in_at && (
                      <Text style={styles.userDetail}>
                        Last Sign In: {formatDate(user.last_sign_in_at)}
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.userActions}>
                  {/* Role Change Dropdown */}
                  <View style={styles.actionSection}>
                    <Text style={styles.actionLabel}>Change Role:</Text>
                    <View style={styles.roleButtons}>
                      {['customer', 'admin', 'delivery_staff'].map((role) => (
                        <TouchableOpacity
                          key={role}
                          style={[
                            styles.roleButton,
                            user.role === role && styles.roleButtonActive,
                          ]}
                          onPress={() => handleRoleChange(user.id, role)}
                          disabled={user.id === currentUser?.id}
                        >
                          <Text
                            style={[
                              styles.roleButtonText,
                              user.role === role && styles.roleButtonTextActive,
                            ]}
                          >
                            {getUserRoleDisplayName(role)}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  {/* Delete Button */}
                  {user.id !== currentUser?.id && (
                    <Button
                      title="Delete User"
                      onPress={() => handleDeleteUser(user)}
                      variant="outline"
                      size="small"
                      style={styles.deleteButton}
                    />
                  )}
                </View>
              </View>
            ))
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 20,
    paddingBottom: Layout.spacing.large,
    backgroundColor: Colors.surface,
  },
  title: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
  },
  subtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.xs,
  },
  refreshButton: {
    padding: Layout.spacing.small,
  },
  content: {
    flex: 1,
  },
  filtersContainer: {
    padding: Layout.screenPadding,
    gap: Layout.spacing.medium,
  },
  roleFilterContainer: {
    marginTop: Layout.spacing.medium,
  },
  filterLabel: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
    marginBottom: Layout.spacing.small,
  },
  roleFilterButtons: {
    flexDirection: 'row',
    gap: Layout.spacing.small,
  },
  roleFilterButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    borderRadius: Layout.borderRadius.medium,
    borderWidth: 1,
    borderColor: Colors.textSecondary + '40',
    backgroundColor: Colors.surface,
  },
  roleFilterButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  roleFilterText: {
    fontSize: Layout.fontSize.small,
    color: Colors.text,
  },
  roleFilterTextActive: {
    color: Colors.white,
    fontWeight: '500',
  },
  usersContainer: {
    padding: Layout.screenPadding,
  },
  userCard: {
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
    padding: Layout.spacing.medium,
    marginBottom: Layout.spacing.medium,
  },
  userInfo: {
    marginBottom: Layout.spacing.medium,
  },
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  userName: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  roleBadge: {
    paddingHorizontal: Layout.spacing.small,
    paddingVertical: Layout.spacing.xs,
    borderRadius: Layout.borderRadius.small,
  },
  roleText: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
  },
  userEmail: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.small,
  },
  userDetails: {
    gap: Layout.spacing.xs,
  },
  userDetail: {
    fontSize: Layout.fontSize.small,
    color: Colors.textTertiary,
  },
  userActions: {
    gap: Layout.spacing.medium,
  },
  actionSection: {
    gap: Layout.spacing.small,
  },
  actionLabel: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  roleButtons: {
    flexDirection: 'row',
    gap: Layout.spacing.small,
  },
  roleButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    borderRadius: Layout.borderRadius.small,
    borderWidth: 1,
    borderColor: Colors.textSecondary + '40',
    backgroundColor: Colors.background,
  },
  roleButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  roleButtonText: {
    fontSize: Layout.fontSize.small,
    color: Colors.text,
  },
  roleButtonTextActive: {
    color: Colors.white,
    fontWeight: '500',
  },
  deleteButton: {
    borderColor: Colors.error,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Layout.spacing.xl,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
  },
  emptyText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
}); 