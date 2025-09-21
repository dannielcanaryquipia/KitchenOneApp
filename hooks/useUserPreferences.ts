import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const useUserPreferences = (userId?: string) => {
  const [preferences, setPreferences] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPreferences = useCallback(async () => {
    if (!userId) return;

    try {
      setLoading(true);
      setError(null);

      // Check cache first
      const cacheKey = `user_preferences_${userId}`;
      try {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          // Cache for 10 minutes
          if (Date.now() - timestamp < 10 * 60 * 1000) {
            setPreferences(data);
            setLoading(false);
            return;
          }
        }
      } catch (cacheError) {
        console.log('Cache not available, fetching fresh preferences');
      }

      const { data, error } = await supabase
        .from('user_preferences')
        .select('preference_key, preference_value')
        .eq('user_id', userId);

      if (error) throw error;

      // Transform array to object
      const preferencesObj: Record<string, any> = {};
      (data || []).forEach(pref => {
        preferencesObj[pref.preference_key] = pref.preference_value;
      });

      // Cache the result
      try {
        await AsyncStorage.setItem(cacheKey, JSON.stringify({
          data: preferencesObj,
          timestamp: Date.now()
        }));
      } catch (cacheError) {
        console.log('Could not cache preferences');
      }

      setPreferences(preferencesObj);
    } catch (err) {
      console.error('Error loading user preferences:', err);
      setError(err instanceof Error ? err.message : 'Failed to load preferences');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const setPreference = useCallback(async (key: string, value: any) => {
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: userId,
          preference_key: key,
          preference_value: value,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      // Update local state
      setPreferences(prev => ({
        ...prev,
        [key]: value
      }));

      // Clear cache
      const cacheKey = `user_preferences_${userId}`;
      await AsyncStorage.removeItem(cacheKey);

      return true;
    } catch (err) {
      console.error('Error setting preference:', err);
      return false;
    }
  }, [userId]);

  const getPreference = useCallback((key: string, defaultValue?: any) => {
    return preferences[key] !== undefined ? preferences[key] : defaultValue;
  }, [preferences]);

  const removePreference = useCallback(async (key: string) => {
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('user_preferences')
        .delete()
        .eq('user_id', userId)
        .eq('preference_key', key);

      if (error) throw error;

      // Update local state
      setPreferences(prev => {
        const newPrefs = { ...prev };
        delete newPrefs[key];
        return newPrefs;
      });

      // Clear cache
      const cacheKey = `user_preferences_${userId}`;
      await AsyncStorage.removeItem(cacheKey);

      return true;
    } catch (err) {
      console.error('Error removing preference:', err);
      return false;
    }
  }, [userId]);

  const setMultiplePreferences = useCallback(async (prefs: Record<string, any>) => {
    if (!userId) return false;

    try {
      const preferencesArray = Object.entries(prefs).map(([key, value]) => ({
        user_id: userId,
        preference_key: key,
        preference_value: value,
        updated_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('user_preferences')
        .upsert(preferencesArray);

      if (error) throw error;

      // Update local state
      setPreferences(prev => ({
        ...prev,
        ...prefs
      }));

      // Clear cache
      const cacheKey = `user_preferences_${userId}`;
      await AsyncStorage.removeItem(cacheKey);

      return true;
    } catch (err) {
      console.error('Error setting multiple preferences:', err);
      return false;
    }
  }, [userId]);

  const clearAllPreferences = useCallback(async () => {
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('user_preferences')
        .delete()
        .eq('user_id', userId);

      if (error) throw error;

      // Clear local state
      setPreferences({});

      // Clear cache
      const cacheKey = `user_preferences_${userId}`;
      await AsyncStorage.removeItem(cacheKey);

      return true;
    } catch (err) {
      console.error('Error clearing preferences:', err);
      return false;
    }
  }, [userId]);

  const refresh = useCallback(() => {
    if (userId) {
      const cacheKey = `user_preferences_${userId}`;
      AsyncStorage.removeItem(cacheKey);
      loadPreferences();
    }
  }, [userId, loadPreferences]);

  useEffect(() => {
    if (userId) {
      loadPreferences();
    }
  }, [userId, loadPreferences]);

  return {
    preferences,
    loading,
    error,
    setPreference,
    getPreference,
    removePreference,
    setMultiplePreferences,
    clearAllPreferences,
    refresh
  };
};

// Common preference keys
export const PREFERENCE_KEYS = {
  THEME: 'theme',
  LANGUAGE: 'language',
  NOTIFICATIONS: 'notifications',
  ORDER_UPDATES: 'order_updates',
  PROMOTIONS: 'promotions',
  DELIVERY_NOTIFICATIONS: 'delivery_notifications',
  PAYMENT_METHOD: 'default_payment_method',
  DELIVERY_ADDRESS: 'default_delivery_address',
  PIZZA_SIZE: 'default_pizza_size',
  PIZZA_CRUST: 'default_pizza_crust',
  FAVORITE_TOPPINGS: 'favorite_toppings',
  DIETARY_RESTRICTIONS: 'dietary_restrictions',
  ALLERGENS: 'allergens',
  CURRENCY: 'currency',
  TIMEZONE: 'timezone'
} as const;
