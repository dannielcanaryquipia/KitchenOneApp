import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Product, Category, ProductStock, ProductWithCategory } from '../lib/types';
import { useInventoryManagement } from './useInventoryManagement';
import { usePizzaCustomization } from './usePizzaCustomization';

export const useAdminProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const ITEMS_PER_PAGE = 20;

  // Use other hooks
  const { createProductStock, updateStock } = useInventoryManagement();
  const { crusts, toppings, createPizzaOption, addToppingToOption } = usePizzaCustomization();

  const loadProducts = useCallback(async (reset = false) => {
    try {
      setLoading(true);
      setError(null);

      const currentPage = reset ? 0 : page;
      const offset = currentPage * ITEMS_PER_PAGE;

      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          description,
          category_id,
          base_price,
          image_url,
          gallery_image_urls,
          is_available,
          is_recommended,
          is_featured,
          preparation_time_minutes,
          allergens,
          nutritional_info,
          created_at,
          updated_at,
          category:categories(id, name),
          stock:product_stock(
            id,
            quantity,
            last_updated_at
          )
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + ITEMS_PER_PAGE - 1);

      if (error) throw error;

      const transformedData = (data || []).map(transformProduct);

      if (reset) {
        setProducts(transformedData);
        setPage(0);
      } else {
        setProducts(prev => [...prev, ...transformedData]);
        setPage(currentPage + 1);
      }

      setHasMore((data?.length || 0) === ITEMS_PER_PAGE);
    } catch (err) {
      console.error('Error loading products:', err);
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page]);

  const loadCategories = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, created_at')
        .order('name');

      if (error) throw error;
      setCategories((data || []).map(transformCategory));
    } catch (err) {
      console.error('Error loading categories:', err);
    }
  }, []);

  const createProduct = useCallback(async (productData: {
    name: string;
    description?: string;
    category_id?: string;
    base_price: number;
    image_url?: string;
    gallery_image_urls?: string[];
    is_available?: boolean;
    is_recommended?: boolean;
    is_featured?: boolean;
    preparation_time_minutes?: number;
    allergens?: string[];
    nutritional_info?: any;
  }) => {
    try {
      const { data, error } = await supabase
        .from('products')
        .insert({
          ...productData,
          is_available: productData.is_available ?? true,
          is_recommended: productData.is_recommended ?? false,
          is_featured: productData.is_featured ?? false,
          preparation_time_minutes: productData.preparation_time_minutes ?? 30,
          allergens: productData.allergens ?? [],
          gallery_image_urls: productData.gallery_image_urls ?? []
        })
        .select()
        .single();

      if (error) throw error;

      // Create initial stock
      await createProductStock(data.id, 0, 'system');

      // Reload products
      await loadProducts(true);

      return data;
    } catch (err) {
      console.error('Error creating product:', err);
      return null;
    }
  }, [createProductStock, loadProducts]);

  const updateProduct = useCallback(async (
    productId: string,
    updates: Partial<{
      name: string;
      description: string;
      category_id: string;
      base_price: number;
      image_url: string;
      gallery_image_urls: string[];
      is_available: boolean;
      is_recommended: boolean;
      is_featured: boolean;
      preparation_time_minutes: number;
      allergens: string[];
      nutritional_info: any;
    }>
  ) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', productId);

      if (error) throw error;

      // Reload products
      await loadProducts(true);

      return true;
    } catch (err) {
      console.error('Error updating product:', err);
      return false;
    }
  }, [loadProducts]);

  const deleteProduct = useCallback(async (productId: string) => {
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);

      if (error) throw error;

      // Reload products
      await loadProducts(true);

      return true;
    } catch (err) {
      console.error('Error deleting product:', err);
      return false;
    }
  }, [loadProducts]);

  const toggleProductAvailability = useCallback(async (productId: string) => {
    try {
      const product = products.find(p => p.id === productId);
      if (!product) return false;

      const { error } = await supabase
        .from('products')
        .update({
          is_available: !product.is_available,
          updated_at: new Date().toISOString()
        })
        .eq('id', productId);

      if (error) throw error;

      // Reload products
      await loadProducts(true);

      return true;
    } catch (err) {
      console.error('Error toggling product availability:', err);
      return false;
    }
  }, [products, loadProducts]);

  const createCategory = useCallback(async (name: string) => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .insert({ name })
        .select()
        .single();

      if (error) throw error;

      // Reload categories
      await loadCategories();
      return true;
    } catch (err) {
      console.error('Error creating category:', err);
      return false;
    }
  }, [loadCategories]);

  const updateCategory = useCallback(async (categoryId: string, name: string) => {
    try {
      const { error } = await supabase
        .from('categories')
        .update({ name })
        .eq('id', categoryId);

      if (error) throw error;

      // Reload categories
      await loadCategories();

      return true;
    } catch (err) {
      console.error('Error updating category:', err);
      return false;
    }
  }, [loadCategories]);

  const deleteCategory = useCallback(async (categoryId: string) => {
    try {
      // First, check if there are any products using this category
      const { count: productCount, error: countError } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('category_id', categoryId);

      if (countError) throw countError;

      if (productCount && productCount > 0) {
        throw new Error('Cannot delete category with associated products');
      }

      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', categoryId);

      if (error) throw error;

      // Reload categories
      await loadCategories();

      return true;
    } catch (err) {
      console.error('Error deleting category:', err);
      return false;
    }
  }, [loadCategories]);

  const createPizzaProduct = useCallback(async (
    productData: {
      name: string;
      description?: string;
      category_id: string;
      base_price: number;
      image_url?: string;
    },
    pizzaOptions: Array<{
      size: string;
      price: number;
      crust_id: string;
      available_toppings: string[];
    }>
  ) => {
    try {
      // Create the product
      const product = await createProduct(productData);
      if (!product) return null;

      // Create pizza options
      for (const option of pizzaOptions) {
        const pizzaOption = await createPizzaOption(
          product.id,
          option.size,
          option.price,
          option.crust_id
        );

        if (pizzaOption) {
          // Add toppings to the option
          for (const toppingId of option.available_toppings) {
            await addToppingToOption(pizzaOption.id, toppingId);
          }
        }
      }

      return product;
    } catch (err) {
      console.error('Error creating pizza product:', err);
      return null;
    }
  }, [createProduct, createPizzaOption, addToppingToOption]);

  const refresh = useCallback(() => {
    loadProducts(true);
    loadCategories();
  }, [loadProducts, loadCategories]);

  useEffect(() => {
    loadProducts(true);
    loadCategories();
  }, [loadProducts, loadCategories]);

  // Transform functions
  const transformProduct = useCallback((raw: any): ProductWithCategory => ({
    id: raw.id,
    name: raw.name,
    description: raw.description,
    base_price: raw.price || raw.base_price,
    category_id: raw.category_id,
    is_available: raw.is_available,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    gallery_image_urls: raw.gallery_image_urls || [],
    is_recommended: raw.is_recommended,
    is_featured: raw.is_featured,
    preparation_time_minutes: raw.preparation_time_minutes,
    allergens: raw.allergens || [],
    nutritional_info: raw.nutritional_info,
    category: Array.isArray(raw.category) ? raw.category[0] : raw.category,
    stock: Array.isArray(raw.stock) ? raw.stock[0] : raw.stock
  }), []);

  const transformCategory = useCallback((raw: any): Category => ({
    id: raw.id,
    name: raw.name,
    created_at: raw.created_at
  }), []);

  return {
    products,
    categories,
    loading,
    error,
    hasMore,
    loadMore: () => loadProducts(false),
    createProduct,
    updateProduct,
    deleteProduct,
    toggleProductAvailability,
    createCategory,
    updateCategory,
    deleteCategory,
    createPizzaProduct,
    transformProduct,
    transformCategory
  }};
