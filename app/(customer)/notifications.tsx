import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import Card from '../../components/common/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Colors, Layout, Fonts } from '../../constants';
import { formatDate } from '../../lib/utils';

export default function NotificationsScreen() {
  const { profile } = useAuth();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh
  } = useNotifications(profile?.id);
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  }, [refresh]);

  const handleNotificationPress = (notification: any) => {
    // Mark as read if not already read
    if (!notification.is_read) {
      markAsRead(notification.id);
    }

    // Navigate based on notification type
    if (notification.related_order_id) {
      router.push({
        pathname: '/(customer)/orders/[id]',
        params: { id: notification.related_order_id }
      } as any);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      Alert.alert('Error', 'Failed to mark all notifications as read');
    }
  };

  const handleDeleteNotification = async (notificationId: string) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to delete this notification?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteNotification(notificationId);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete notification');
            }
          }
        }
      ]
    );
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'order_update':
        return 'receipt-outline';
      case 'payment':
        return 'card-outline';
      case 'delivery':
        return 'bicycle-outline';
      case 'system':
        return 'information-circle-outline';
      default:
        return 'notifications-outline';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'order_update':
        return Colors.primary;
      case 'payment':
        return Colors.success;
      case 'delivery':
        return Colors.info;
      case 'system':
        return Colors.warning;
      default:
        return Colors.textSecondary;
    }
  };

  const renderNotification = (notification: any) => (
    <Card
      key={notification.id}
      style={[
        styles.notificationCard as any,
        !notification.is_read ? styles.unreadNotification : null
      ].filter(Boolean) as any}
    >
      <TouchableOpacity
        onPress={() => handleNotificationPress(notification)}
        style={styles.notificationContent}
      >
        <View style={styles.notificationIcon}>
          <Ionicons
            name={getNotificationIcon(notification.type) as any}
            size={24}
            color={getNotificationColor(notification.type)}
          />
        </View>
        <View style={styles.notificationInfo}>
          <Text style={styles.notificationTitle}>
            {notification.title}
          </Text>
          <Text style={styles.notificationMessage}>
            {notification.message}
          </Text>
          <Text style={styles.notificationDate}>
            {formatDate(notification.created_at)}
          </Text>
        </View>
        <View style={styles.notificationActions}>
          {!notification.is_read && (
            <View style={styles.unreadDot} />
          )}
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteNotification(notification.id)}
          >
            <Ionicons name="trash-outline" size={16} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Card>
  );

  if (loading && !refreshing) {
    return <LoadingSpinner fullScreen text="Loading notifications..." />;
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color={Colors.error} />
        <Text style={styles.errorTitle}>Error Loading Notifications</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refresh}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <Text style={styles.unreadCount}>
              {unreadCount} unread
            </Text>
          )}
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            style={styles.markAllButton}
            onPress={handleMarkAllAsRead}
          >
            <Text style={styles.markAllButtonText}>Mark All Read</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-outline" size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No Notifications</Text>
            <Text style={styles.emptyMessage}>
              You're all caught up! New notifications will appear here.
            </Text>
          </View>
        ) : (
          <View style={styles.notificationsList}>
            {notifications.map(renderNotification)}
          </View>
        )}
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
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: Layout.fontSize.xl,
    fontWeight: '600',
    color: Colors.text,
  },
  unreadCount: {
    fontSize: Layout.fontSize.small,
    color: Colors.primary,
    marginTop: Layout.spacing.xs,
  },
  markAllButton: {
    paddingHorizontal: Layout.spacing.medium,
    paddingVertical: Layout.spacing.small,
    backgroundColor: Colors.primary + '20',
    borderRadius: Layout.borderRadius.small,
  },
  markAllButtonText: {
    color: Colors.primary,
    fontSize: Layout.fontSize.small,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  notificationsList: {
    padding: Layout.screenPadding,
  },
  notificationCard: {
    marginBottom: Layout.spacing.small,
  },
  unreadNotification: {
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Layout.spacing.medium,
  },
  notificationInfo: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.xs,
  },
  notificationMessage: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
  },
  notificationDate: {
    fontSize: Layout.fontSize.xs,
    color: Colors.textTertiary,
  },
  notificationActions: {
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 40,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    marginBottom: Layout.spacing.small,
  },
  deleteButton: {
    padding: Layout.spacing.small,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Layout.screenPadding,
    paddingTop: Layout.screenPadding + 60,
  },
  emptyTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
  },
  emptyMessage: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Layout.screenPadding,
  },
  errorTitle: {
    fontSize: Layout.fontSize.large,
    fontWeight: '600',
    color: Colors.text,
    marginTop: Layout.spacing.medium,
    marginBottom: Layout.spacing.small,
  },
  errorText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Layout.spacing.large,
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
});