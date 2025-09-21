import React, { useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import { useAdminDashboard } from '../../hooks/useAdminDashboard';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Colors, Layout } from '../../constants';
import { formatCurrency } from '../../lib/utils';
import { OrderStatus, Order, ProductStock, AdminDashboard } from '../../lib/types';

type QuickAction = {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  onPress: () => void;
};

export default function AdminDashboardScreen() {
  const { user, profile, loading: authLoading } = useAuth();
  const { dashboard, loading, error, refresh } = useAdminDashboard();

  useEffect(() => {
    if (!authLoading) {
      refresh();
    }
  }, [authLoading, refresh]);

  // Show loading if auth is still loading
  if (authLoading) {
    return <LoadingSpinner fullScreen text="Loading..." />;
  }

  // Show error if no user or profile
  if (!user || !profile) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
          <Text style={styles.errorTitle}>Access Denied</Text>
          <Text style={styles.errorText}>
            You don't have permission to access the admin dashboard.
          </Text>
          <TouchableOpacity 
            style={styles.signOutButton}
            onPress={() => router.replace('/sign-in')}
          >
            <Text style={styles.signOutButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Show error if user is not admin
  if (profile.role !== 'admin') {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="shield-outline" size={64} color={Colors.warning} />
          <Text style={styles.errorTitle}>Admin Access Required</Text>
          <Text style={styles.errorText}>
            You need admin privileges to access this dashboard.
          </Text>
          <TouchableOpacity 
            style={styles.signOutButton}
            onPress={() => router.replace('/(customer)' as any)}
          >
            <Text style={styles.signOutButtonText}>Go to Customer Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const getStatusColor = (status: OrderStatus): string => {
    switch (status) {
      case 'Pending':
        return Colors.warning;
      case 'Preparing':
        return Colors.primary;
      case 'Ready for Pickup':
        return Colors.info;
      case 'Out for Delivery':
        return Colors.info;
      case 'Delivered':
        return Colors.success;
      case 'Cancelled':
        return Colors.error;
      default:
        return Colors.textSecondary;
    }
  };

  const quickActions: QuickAction[] = [
    {
      title: 'Add Product',
      subtitle: 'Add new menu item',
      icon: 'add-circle-outline',
      color: Colors.primary,
      onPress: () => router.push('/(admin)/products/new'),
    },
    {
      title: 'View Orders',
      subtitle: 'Manage all orders',
      icon: 'receipt-outline',
      color: Colors.secondary,
      onPress: () => router.push('/(admin)/orders'),
    },
    {
      title: 'Manage Menu',
      subtitle: 'Edit categories & items',
      icon: 'restaurant-outline',
      color: Colors.success,
      onPress: () => router.push('/(admin)/products'),
    },
    {
      title: 'Analytics',
      subtitle: 'View sales reports',
      icon: 'stats-chart-outline',
      color: Colors.warning,
      onPress: () => Alert.alert('Analytics', 'Coming soon!'),
    },
    {
      title: 'Admin Profile',
      subtitle: 'Edit your profile',
      icon: 'person-circle-outline',
      color: Colors.primary,
      onPress: () => router.push('/(admin)/profile'),
    },
  ];

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading dashboard..." />;
  }

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
          <Text style={styles.errorTitle}>Error Loading Data</Text>
          <Text style={styles.errorText}>
            {error as string}
          </Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={() => refresh()}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.userName}>{profile.full_name || user.email || 'Admin'}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.profileButton}
            onPress={() => router.push('/(admin)/profile')}
          >
            <Ionicons name="person-circle-outline" size={32} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Stats Cards */}
      <View style={styles.statsContainer}>
          <Card style={styles.statCard}>
            <View style={styles.statHeader}>
              <Ionicons name="receipt-outline" size={24} color={Colors.primary} />
              <Text style={styles.statLabel}>Total Orders</Text>
            </View>
            <Text style={styles.statNumber}>{dashboard?.totalOrders || 0}</Text>
            <Text style={styles.statSubtext}>
              {dashboard?.pendingOrders || 0} pending
            </Text>
          </Card>

          <Card style={styles.statCard}>
            <View style={styles.statHeader}>
              <Ionicons name="cash-outline" size={24} color={Colors.success} />
              <Text style={styles.statLabel}>Revenue</Text>
        </View>
            <Text style={styles.statNumber}>
              {formatCurrency(dashboard?.totalRevenue || 0)}
            </Text>
            <Text style={styles.statSubtext}>This month</Text>
          </Card>
      </View>

      {/* Quick Actions */}
      <View style={[styles.section, { paddingTop: 0 }]}>
        <View style={styles.quickActionsGrid}>
            {quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={styles.quickActionCard}
                onPress={action.onPress}
              >
                <View style={[styles.actionIcon, { backgroundColor: action.color + '20' }]}>
                  <Ionicons name={action.icon as any} size={24} color={action.color} />
                </View>
                <View style={{ flex: 1, justifyContent: 'center', width: '100%' }}>
                  <Text style={styles.actionTitle} numberOfLines={2} ellipsizeMode="tail">
                    {action.title}
                  </Text>
                  <Text style={styles.actionSubtitle} numberOfLines={2} ellipsizeMode="tail">
                    {action.subtitle}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
        </View>
      </View>

      {/* Recent Orders */}
        {dashboard?.recentOrders && dashboard.recentOrders.length > 0 && (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
              <TouchableOpacity onPress={() => router.push('/(admin)/orders')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
        </View>
            <View style={styles.recentOrdersList}>
              {dashboard.recentOrders.slice(0, 3).map((order: Order) => (
                <Card key={order.id} style={styles.orderCard}>
                  <View style={styles.orderHeader}>
                    <Text style={styles.orderId}>#{order.id.slice(0, 8)}</Text>
                    <Text style={[styles.orderStatus, { color: getStatusColor(order.status) }]}>
                      {order.status}
                </Text>
              </View>
                  <Text style={styles.orderCustomer}>
                    {order.user?.full_name || 'Unknown Customer'}
                  </Text>
                  <Text style={styles.orderAmount}>
                    {formatCurrency(order.total_amount)}
                  </Text>
                </Card>
              ))}
            </View>
          </View>
        )}

        {/* Low Stock Alert */}
        {dashboard?.lowStockProducts && dashboard.lowStockProducts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Low Stock Alert</Text>
              <TouchableOpacity onPress={() => router.push('/(admin)/products')}>
                <Text style={styles.viewAllText}>Manage</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.lowStockList}>
              {dashboard.lowStockProducts.slice(0, 3).map((stock: ProductStock) => (
                <Card key={stock.product?.id} style={styles.stockCard}>
                  <View style={styles.stockHeader}>
                    <Text style={styles.stockProductName}>
                      {stock.product?.name || 'Unknown Product'}
                    </Text>
                    <Text style={[styles.stockQuantity, { 
                      color: stock.quantity <= 5 ? Colors.error : Colors.warning 
                    }]}>
                      {stock.quantity} left
                    </Text>
                  </View>
          </Card>
              ))}
            </View>
        </View>
      )}
    </ScrollView>
    
    {/* Floating Action Button for Add Product */}
    <TouchableOpacity 
      style={styles.fab}
      onPress={() => router.push('/(admin)/products/new')}
    >
      <Ionicons name="add" size={24} color={Colors.white} />
    </TouchableOpacity>
    </View>
  );
}

type Styles = {
  [key: string]: ViewStyle | TextStyle;
};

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
  welcomeText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  userName: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
  },
  profileButton: {
    padding: 4,
    borderRadius: 20,
    marginLeft: 4,
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.large,
    gap: Layout.spacing.medium,
  },
  statCard: {
    flex: 1,
    padding: Layout.spacing.medium,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Layout.spacing.small,
  },
  statLabel: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginLeft: Layout.spacing.small,
  },
  statNumber: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  statSubtext: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
  },
  section: {
    marginBottom: Layout.spacing.large,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    marginBottom: Layout.spacing.medium,
  },
  sectionTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
  },
  viewAllText: {
    fontSize: Layout.fontSize.small,
    color: Colors.text, // Changed from Colors.primary to Colors.text (black)
    fontWeight: '500',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Layout.screenPadding,
    gap: 12,
    justifyContent: 'space-between',
  },
  quickActionCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Layout.borderRadius.medium,
    padding: 16,
    alignItems: 'center',
    aspectRatio: 1,
    justifyContent: 'space-between',
    ...Layout.shadow.small,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 4,
    width: '100%',
  },
  actionSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    color: Colors.textSecondary,
    width: '100%',
  },
  recentOrdersList: {
    paddingHorizontal: Layout.screenPadding,
  },
  orderCard: {
    marginBottom: Layout.spacing.small,
    padding: Layout.spacing.medium,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  orderId: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
  },
  orderStatus: {
    fontSize: Layout.fontSize.small,
    fontWeight: '500',
  },
  orderCustomer: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  orderAmount: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
  },
  lowStockList: {
    paddingHorizontal: Layout.screenPadding,
  },
  stockCard: {
    marginBottom: Layout.spacing.small,
    padding: Layout.spacing.medium,
  },
  stockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockProductName: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '500',
    color: Colors.text,
  },
  stockQuantity: {
    fontSize: Layout.fontSize.small,
    fontWeight: '600',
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
  signOutButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Layout.spacing.large,
    paddingVertical: Layout.spacing.medium,
    borderRadius: Layout.borderRadius.medium,
  },
  signOutButtonText: {
    color: Colors.white,
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
  },
  retryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Layout.spacing.large,
    paddingVertical: Layout.spacing.medium,
    borderRadius: Layout.borderRadius.medium,
  },
  retryButtonText: {
    color: Colors.white,
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: Layout.screenPadding + Layout.spacing.medium,
    right: Layout.screenPadding,
    backgroundColor: Colors.primary,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: Colors.primary + '20',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
});