import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import { Address, AddressForm } from '../lib/types';

export const useAddresses = (userId?: string) => {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAddresses = async () => {
    const currentUserId = userId || user?.id;
    if (!currentUserId) {
      setAddresses([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error: queryError } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', currentUserId)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

      if (queryError) {
        throw new Error(queryError.message);
      }

      setAddresses(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load addresses');
    } finally {
      setLoading(false);
    }
  };

  const addAddress = async (addressData: AddressForm): Promise<boolean> => {
    const currentUserId = userId || user?.id;
    if (!currentUserId) return false;

    try {
      setError(null);

      // If this is the first address or marked as default, set it as default
      if (addressData.is_default || addresses.length === 0) {
        // First, unset all existing default addresses
        if (addressData.is_default) {
          await supabase
            .from('addresses')
            .update({ is_default: false })
            .eq('user_id', currentUserId)
            .eq('is_default', true);
        }
      }

      const { error } = await supabase
        .from('addresses')
        .insert([
          {
            user_id: currentUserId,
            label: addressData.label,
            full_address: addressData.full_address,
            is_default: addressData.is_default || addresses.length === 0,
          },
        ]);

      if (error) {
        throw new Error(error.message);
      }

      // Refresh the addresses list
      await loadAddresses();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add address');
      return false;
    }
  };

  const updateAddress = async (addressId: string, addressData: AddressForm): Promise<boolean> => {
    const currentUserId = userId || user?.id;
    if (!currentUserId) return false;

    try {
      setError(null);

      // If this address is being set as default, unset all other defaults
      if (addressData.is_default) {
        await supabase
          .from('addresses')
          .update({ is_default: false })
          .eq('user_id', currentUserId)
          .eq('is_default', true)
          .neq('id', addressId);
      }

      const { error } = await supabase
        .from('addresses')
        .update({
          label: addressData.label,
          full_address: addressData.full_address,
          is_default: addressData.is_default,
        })
        .eq('id', addressId)
        .eq('user_id', currentUserId);

      if (error) {
        throw new Error(error.message);
      }

      // Refresh the addresses list
      await loadAddresses();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update address');
      return false;
    }
  };

  const deleteAddress = async (addressId: string): Promise<boolean> => {
    const currentUserId = userId || user?.id;
    if (!currentUserId) return false;

    try {
      setError(null);

      const { error } = await supabase
        .from('addresses')
        .delete()
        .eq('id', addressId)
        .eq('user_id', currentUserId);

      if (error) {
        throw new Error(error.message);
      }

      // Refresh the addresses list
      await loadAddresses();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete address');
      return false;
    }
  };

  const setDefaultAddress = async (addressId: string): Promise<boolean> => {
    const currentUserId = userId || user?.id;
    if (!currentUserId) return false;

    try {
      setError(null);

      // First, unset all existing default addresses
      await supabase
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', currentUserId)
        .eq('is_default', true);

      // Then set the new default address
      const { error } = await supabase
        .from('addresses')
        .update({ is_default: true })
        .eq('id', addressId)
        .eq('user_id', currentUserId);

      if (error) {
        throw new Error(error.message);
      }

      // Refresh the addresses list
      await loadAddresses();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set default address');
      return false;
    }
  };

  const getDefaultAddress = (): Address | null => {
    return addresses.find(addr => addr.is_default) || null;
  };

  useEffect(() => {
    loadAddresses();
  }, [userId, user?.id]);

  return {
    addresses,
    loading,
    error,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    getDefaultAddress,
    refresh: loadAddresses,
  };
}; 