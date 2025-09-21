import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { SavedProduct, Product } from '../lib/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache for saved products
const savedProductsCache = new Map<string, { data: SavedProduct[], timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const useSavedProducts = (userId?: string) => {
  const [savedProducts, setSavedProducts] = useState<SavedProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSavedProducts = useCallback(async () => {
    if (!userId) return;

    try {
      setLoading(true);
      setError(null);

      // Check cache first
      const cacheKey = `saved_products_${userId}`;
      const cached = savedProductsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        setSavedProducts(cached.data);
        setLoading(false);
        return;
      }

      // Fetch saved products with product details
      const { data, error } = await supabase
        .from('saved_products')
        .select(`
          id,
          user_id,
          product_id,
          created_at,
          product:products(
            id,
            name,
            description,
            base_price,
            image_url,
            is_available,
            is_recommended,
            category:categories(id, name)
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const transformedData = (data || []).map(transformSavedProduct);
      
      // Cache the result
      savedProductsCache.set(cacheKey, {
        data: transformedData,
        timestamp: Date.now()
      });

      setSavedProducts(transformedData);
    } catch (err) {
      console.error('Error loading saved products:', err);
      setError(err instanceof Error ? err.message : 'Failed to load saved products');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const saveProduct = useCallback(async (productId: string) => {
    if (!userId) return false;

    try {
      // Check if already saved
      const { data: existing } = await supabase
        .from('saved_products')
        .select('id')
        .eq('user_id', userId)
        .eq('product_id', productId)
        .single();

      if (existing) {
        console.log('Product already saved');
        return false;
      }

      // Save the product
      const { error } = await supabase
        .from('saved_products')
        .insert({
          user_id: userId,
          product_id: productId
        });

      if (error) throw error;

      // Clear cache and reload
      savedProductsCache.delete(`saved_products_${userId}`);
      await loadSavedProducts();

      return true;
    } catch (err) {
      console.error('Error saving product:', err);
      return false;
    }
  }, [userId, loadSavedProducts]);

  const unsaveProduct = useCallback(async (productId: string) => {
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('saved_products')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId);

      if (error) throw error;

      // Clear cache and reload
      savedProductsCache.delete(`saved_products_${userId}`);
      await loadSavedProducts();

      return true;
    } catch (err) {
      console.error('Error unsaving product:', err);
      return false;
    }
  }, [userId, loadSavedProducts]);

  const isSaved = useCallback((productId: string) => {
    return savedProducts.some(sp => sp.product_id === productId);
  }, [savedProducts]);

  const toggleSave = useCallback(async (productId: string) => {
    if (isSaved(productId)) {
      return await unsaveProduct(productId);
    } else {
      return await saveProduct(productId);
    }
  }, [isSaved, saveProduct, unsaveProduct]);

  const refresh = useCallback(() => {
    if (userId) {
      savedProductsCache.delete(`saved_products_${userId}`);
      loadSavedProducts();
    }
  }, [userId, loadSavedProducts]);

  useEffect(() => {
    if (userId) {
      loadSavedProducts();
    }
  }, [userId, loadSavedProducts]);

  return {
    savedProducts,
    loading,
    error,
    saveProduct,
    unsaveProduct,
    isSaved,
    toggleSave,
    refresh
  };
};

// Transform function
const transformSavedProduct = (raw: any): SavedProduct => ({
  id: raw.id,
  user_id: raw.user_id,
  product_id: raw.product_id,
  created_at: raw.created_at,
  product: raw.product ? {
    id: raw.product.id,
    name: raw.product.name,
    description: raw.product.description || '',
    base_price: raw.product.base_price,
    image_url: raw.product.image_url,
    is_available: raw.product.is_available,
    is_recommended: raw.product.is_recommended,
    created_at: raw.product.created_at || '',
    updated_at: raw.product.updated_at || '',
    gallery_image_urls: [],
    preparation_time_minutes: undefined,
    allergens: [],
    nutritional_info: undefined,
    category: Array.isArray(raw.product.category) ? raw.product.category[0] : raw.product.category,
  } : undefined
});