import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Notification } from '../lib/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache for notifications
const notificationsCache = new Map<string, { data: Notification[], timestamp: number }>();
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes for real-time updates

export const useNotifications = (userId?: string) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!userId) return;

    try {
      setLoading(true);
      setError(null);

      // Check cache first
      const cacheKey = `notifications_${userId}`;
      const cached = notificationsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        setNotifications(cached.data);
        setUnreadCount(cached.data.filter(n => !n.is_read).length);
        setLoading(false);
        return;
      }

      // Fetch notifications with related order details
      const { data, error } = await supabase
        .from('notifications')
        .select(`
          id,
          user_id,
          title,
          message,
          type,
          is_read,
          related_order_id,
          created_at,
          related_order:orders(
            id,
            status,
            total_amount,
            created_at
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const transformedData = (data || []).map(transformNotification);
      
      // Cache the result
      notificationsCache.set(cacheKey, {
        data: transformedData,
        timestamp: Date.now()
      });

      setNotifications(transformedData);
      setUnreadCount(transformedData.filter(n => !n.is_read).length);
    } catch (err) {
      console.error('Error loading notifications:', err);
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;

      // Update local state
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));

      // Clear cache to force refresh
      if (userId) {
        notificationsCache.delete(`notifications_${userId}`);
      }
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  }, [userId]);

  const markAllAsRead = useCallback(async () => {
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error) throw error;

      // Update local state
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);

      // Clear cache
      notificationsCache.delete(`notifications_${userId}`);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  }, [userId]);

  const createNotification = useCallback(async (
    title: string,
    message: string,
    type: 'order_update' | 'payment' | 'delivery' | 'system',
    relatedOrderId?: string
  ) => {
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          title,
          message,
          type,
          related_order_id: relatedOrderId
        });

      if (error) throw error;

      // Clear cache and reload
      notificationsCache.delete(`notifications_${userId}`);
      await loadNotifications();

      return true;
    } catch (err) {
      console.error('Error creating notification:', err);
      return false;
    }
  }, [userId, loadNotifications]);

  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;

      // Update local state
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      setUnreadCount(prev => Math.max(0, prev - 1));

      // Clear cache
      if (userId) {
        notificationsCache.delete(`notifications_${userId}`);
      }
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  }, [userId]);

  const refresh = useCallback(() => {
    if (userId) {
      notificationsCache.delete(`notifications_${userId}`);
      loadNotifications();
    }
  }, [userId, loadNotifications]);

  // Set up real-time subscription
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        () => {
          // Refresh notifications when new ones are added
          refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, refresh]);

  useEffect(() => {
    if (userId) {
      loadNotifications();
    }
  }, [userId, loadNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    createNotification,
    deleteNotification,
    refresh
  };
};

// Transform function
const transformNotification = (raw: any): Notification => ({
  id: raw.id,
  user_id: raw.user_id,
  title: raw.title,
  message: raw.message,
  type: raw.type,
  is_read: raw.is_read,
  related_order_id: raw.related_order_id,
  created_at: raw.created_at,
  related_order: raw.related_order ? {
    id: raw.related_order.id,
    user_id: '',
    delivery_address_id: '',
    total_amount: raw.related_order.total_amount,
    status: raw.related_order.status,
    payment_method: '',
    payment_status: 'Pending',
    order_notes: '',
    created_at: raw.related_order.created_at,
    updated_at: '',
    delivery_address: undefined,
    user: undefined,
    order_items: [],
    delivery_assignment: undefined,
    payment_transactions: []
  } : undefined
});