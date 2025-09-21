import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Product, Category } from '../lib/types';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cache for storing fetched data
const productCache = new Map<string, Product>();
const categoryCache = new Map<string, Category>();
const productsListCache = new Map<string, { data: Product[], timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Debounce utility
const debounce = (func: Function, delay: number) => {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

export const useProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const lastFetchRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const ITEMS_PER_PAGE = 8; // Reduced from 12 to minimize data transfer

  const loadProducts = useCallback(async (reset = false) => {
    try {
      // Cancel previous request if still pending
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      setLoading(true);
      setError(null);

      const currentPage = reset ? 0 : page;
      const offset = currentPage * ITEMS_PER_PAGE;
      const cacheKey = `products_${currentPage}`;

      // Check cache first
      const cached = productsListCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        if (reset) {
          setProducts(cached.data);
          setPage(0);
        } else {
          setProducts(prev => [...prev, ...cached.data]);
          setPage(currentPage + 1);
        }
        setHasMore(cached.data.length === ITEMS_PER_PAGE);
        setLoading(false);
        return;
      }

      // Ultra-optimized query: only fetch essential columns for product listing
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          base_price,
          image_url,
          is_recommended,
          is_available,
          category:categories(name)
        `)
        .eq('is_available', true)
        .order('is_recommended', { ascending: false }) // Show recommended first
        .order('created_at', { ascending: false })
        .range(offset, offset + ITEMS_PER_PAGE - 1);

      if (error) throw error;

      console.log('Customer: Products loaded:', data?.length || 0);
      data?.forEach(product => {
        console.log('Customer: Product:', {
          id: product.id,
          name: product.name,
          available: product.is_available,
          recommended: product.is_recommended
        });
      });

      const transformedData = (data || []).map(transformProduct);

      // Cache the result
      productsListCache.set(cacheKey, {
        data: transformedData,
        timestamp: Date.now()
      });

      if (reset) {
        setProducts(transformedData);
        setPage(0);
      } else {
        setProducts(prev => [...prev, ...transformedData]);
        setPage(currentPage + 1);
      }

      setHasMore((data?.length || 0) === ITEMS_PER_PAGE);
      lastFetchRef.current = Date.now();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error('Error loading products:', err);
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page]);

  const loadCategories = useCallback(async () => {
    try {
      // Check cache first
      const cached = Array.from(categoryCache.values());
      if (cached.length > 0) {
        setCategories(cached);
        return;
      }

      // Optimized query: only fetch essential columns
      const { data, error } = await supabase
        .from('categories')
        .select('id, name')
        .order('name');

      if (error) throw error;
      
      const transformedData = (data || []).map(transformCategory);
      
      // Cache categories
      transformedData.forEach(category => {
        categoryCache.set(category.id, category);
      });
      
      setCategories(transformedData);
    } catch (err) {
      console.error('Error loading categories:', err);
    }
  }, []);

  const getProductById = useCallback(async (productId: string): Promise<Product | null> => {
    try {
      // Check cache first
      const cached = productCache.get(productId);
      if (cached) {
        return cached;
      }

      // Optimized query: fetch detailed product info only when needed
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          description,
          base_price,
          image_url,
          gallery_image_urls,
          is_available,
          is_recommended,
          preparation_time_minutes,
          allergens,
          nutritional_info,
          category:categories(id, name)
        `)
        .eq('id', productId)
        .single();

      if (error) throw error;
      
      const transformed = data ? transformProduct(data) : null;
      
      // Cache the result
      if (transformed) {
        productCache.set(productId, transformed);
      }
      
      return transformed;
    } catch (err) {
      console.error('Error getting product:', err);
      return null;
    }
  }, []);

  const getProductsByCategory = useCallback(async (categoryId: string, reset = false) => {
    try {
      // Cancel previous request if still pending
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      setLoading(true);
      setError(null);

      const currentPage = reset ? 0 : page;
      const offset = currentPage * ITEMS_PER_PAGE;
      const cacheKey = `products_category_${categoryId}_${currentPage}`;

      // Check cache first
      const cached = productsListCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        if (reset) {
          setProducts(cached.data);
          setPage(0);
        } else {
          setProducts(prev => [...prev, ...cached.data]);
          setPage(currentPage + 1);
        }
        setHasMore(cached.data.length === ITEMS_PER_PAGE);
        setLoading(false);
        return;
      }

      // Optimized query: only fetch essential columns
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          base_price,
          image_url,
          is_available,
          is_recommended,
          category:categories(id, name)
        `)
        .eq('category_id', categoryId)
        .eq('is_available', true)
        .order('created_at', { ascending: false })
        .range(offset, offset + ITEMS_PER_PAGE - 1);

      if (error) throw error;

      const transformedData = (data || []).map(transformProduct);

      // Cache the result
      productsListCache.set(cacheKey, {
        data: transformedData,
        timestamp: Date.now()
      });

      if (reset) {
        setProducts(transformedData);
        setPage(0);
      } else {
        setProducts(prev => [...prev, ...transformedData]);
        setPage(currentPage + 1);
      }

      setHasMore((data?.length || 0) === ITEMS_PER_PAGE);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error('Error loading products by category:', err);
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page]);

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      loadProducts(false);
    }
  }, [loading, hasMore, loadProducts]);

  // Debounced refresh function
  const debouncedRefresh = useCallback(
    debounce(() => loadProducts(true), 300),
    [loadProducts]
  );

  useEffect(() => {
    loadProducts(true);
    loadCategories();
  }, []);

  // Clear cache when component unmounts
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    products,
    categories,
    loading,
    error,
    hasMore,
    getProductById,
    getProductsByCategory,
    loadMore,
    refresh: debouncedRefresh
  };
};

// Hook for single product with caching
export const useProduct = (productId: string) => {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadProduct = async () => {
      if (!productId) return;

      try {
        setLoading(true);
        setError(null);

        // Check cache first
        const cached = productCache.get(productId);
        if (cached) {
          setProduct(cached);
          setLoading(false);
          return;
        }

        const { data, error: queryError } = await supabase
          .from('products')
          .select(`
            id,
            name,
            description,
            base_price,
            image_url,
            gallery_image_urls,
            is_available,
            is_recommended,
            preparation_time_minutes,
            allergens,
            nutritional_info,
            category:categories(id, name)
          `)
          .eq('id', productId)
          .single();

        if (queryError) {
          throw new Error(queryError.message);
        }

        const transformed = data ? transformProduct(data) : null;
        
        // Cache the result
        if (transformed) {
          productCache.set(productId, transformed);
        }
        
        setProduct(transformed);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load product');
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [productId]);

  return { product, loading, error };
};

// Hook for featured products - optimized to only fetch recommended items
export const useFeaturedProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadFeaturedProducts = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check cache first
        const cached = productsListCache.get('featured_products');
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
          setProducts(cached.data);
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from('products')
          .select(`
            id,
            name,
            description,
            base_price,
            image_url,
            is_available,
            category:categories(id, name)
          `)
          .eq('is_available', true)
          .eq('is_recommended', true)
          .limit(6); // Reduced limit

        if (error) throw error;

        const transformedData = (data || []).map(transformProduct);
        
        // Cache the result
        productsListCache.set('featured_products', {
          data: transformedData,
          timestamp: Date.now()
        });

        setProducts(transformedData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load featured products');
      } finally {
        setLoading(false);
      }
    };

    loadFeaturedProducts();
  }, []);

  return { products, loading, error };
};

// Hook for category products - optimized version
export const useCategoryProducts = (categoryId: string) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const ITEMS_PER_PAGE = 8;

  const loadCategoryProducts = useCallback(async (reset = false) => {
    if (!categoryId) return;

    try {
      setLoading(true);
      setError(null);

      const currentPage = reset ? 0 : page;
      const offset = currentPage * ITEMS_PER_PAGE;
      const cacheKey = `category_${categoryId}_${currentPage}`;

      // Check cache first
      const cached = productsListCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        if (reset) {
          setProducts(cached.data);
          setPage(0);
        } else {
          setProducts(prev => [...prev, ...cached.data]);
          setPage(currentPage + 1);
        }
        setHasMore(cached.data.length === ITEMS_PER_PAGE);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          description,
          base_price,
          image_url,
          is_available,
          category:categories(id, name)
        `)
        .eq('category_id', categoryId)
        .eq('is_available', true)
        .order('created_at', { ascending: false })
        .range(offset, offset + ITEMS_PER_PAGE - 1);

      if (error) throw error;

      const transformedData = (data || []).map(transformProduct);

      // Cache the result
      productsListCache.set(cacheKey, {
        data: transformedData,
        timestamp: Date.now()
      });

      if (reset) {
        setProducts(transformedData);
        setPage(0);
      } else {
        setProducts(prev => [...prev, ...transformedData]);
        setPage(currentPage + 1);
      }

      setHasMore((data?.length || 0) === ITEMS_PER_PAGE);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load category products');
    } finally {
      setLoading(false);
    }
  }, [categoryId, page]);

  useEffect(() => {
    if (categoryId) {
      loadCategoryProducts(true);
    }
  }, [categoryId]);

  return {
    products,
    loading,
    error,
    hasMore,
    loadMore: () => loadCategoryProducts(false),
    refresh: () => loadCategoryProducts(true)
  };
};

// Hook for AI-based recommendations - optimized
export const useRecommendations = (userId: string, limit = 3) => { // Reduced limit
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadRecommendations = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check cache first
        const cached = productsListCache.get(`recommendations_${userId}`);
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
          setRecommendations(cached.data);
          setLoading(false);
          return;
        }

        // Optimized query: only fetch essential data
        const { data, error: queryError } = await supabase
          .from('products')
          .select(`
            id,
            name,
            base_price,
            image_url,
            is_available,
            category:categories(id, name)
          `)
          .eq('is_available', true)
          .eq('is_recommended', true)
          .limit(limit);

        if (queryError) {
          throw new Error(queryError.message);
        }

        const transformedData = (data || []).map(transformProduct);
        
        // Cache the result
        productsListCache.set(`recommendations_${userId}`, {
          data: transformedData,
          timestamp: Date.now()
        });

        setRecommendations(transformedData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load recommendations');
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      loadRecommendations();
    }
  }, [userId, limit]);

  return { recommendations, loading, error };
};

// Lightweight hook for homepage - fetches minimal data but shows more products
export const useHomepageProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHomepageProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Check cache first (use AsyncStorage for React Native compatibility)
      try {
        const cached = await AsyncStorage.getItem('kitchenone_homepage_products');
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          // Cache for 5 minutes
          if (Date.now() - timestamp < 5 * 60 * 1000) {
            setProducts(data);
            setLoading(false);
            return;
          }
        }
      } catch (cacheError) {
        console.log('Cache not available, fetching fresh data');
      }

      // Enhanced query for homepage - show more products and include recommended ones
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          description,
          base_price,
          image_url,
          is_recommended,
          is_available,
          created_at,
          updated_at,
          category:categories!inner(id, name)
        `)
        .eq('is_available', true)
        .order('is_recommended', { ascending: false }) // Show recommended first
        .order('created_at', { ascending: false })
        .limit(20); // Increased to show more products

      if (error) throw error;

      console.log('Homepage: Products loaded:', data?.length || 0);
      data?.forEach(product => {
        console.log('Homepage: Product:', {
          id: product.id,
          name: product.name,
          available: product.is_available,
          recommended: product.is_recommended,
          category: ((product.category as any)?.name) || 'No category'
        });
      });

      const transformedData = (data || []).map(transformProduct);

      // Cache the result
      try {
        await AsyncStorage.setItem('kitchenone_homepage_products', JSON.stringify({
          data: transformedData,
          timestamp: Date.now()
        }));
      } catch (cacheError) {
        console.log('Could not cache homepage products');
      }

      setProducts(transformedData);
    } catch (err) {
      console.error('Error loading homepage products:', err);
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    AsyncStorage.removeItem('kitchenone_homepage_products');
    loadHomepageProducts();
  }, [loadHomepageProducts]);

  useEffect(() => {
    loadHomepageProducts();
  }, [loadHomepageProducts]);

  return { products, loading, error, refresh };
};

// Hook for categories - optimized for React Native
export const useCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Check cache first (use AsyncStorage for React Native compatibility)
      try {
        const cached = await AsyncStorage.getItem('kitchenone_categories');
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          // Cache for 10 minutes
          if (Date.now() - timestamp < 10 * 60 * 1000) {
            setCategories(data);
            setLoading(false);
            return;
          }
        }
      } catch (cacheError) {
        console.log('Cache not available, fetching fresh categories');
      }

      // Fetch categories with all necessary fields
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, created_at')
        .order('name');

      if (error) throw error;
      
      const transformedData = (data || []).map(transformCategory);
      
      // Cache the categories
      try {
        await AsyncStorage.setItem('kitchenone_categories', JSON.stringify({
          data: transformedData,
          timestamp: Date.now()
        }));
      } catch (cacheError) {
        console.log('Could not cache categories');
      }
      
      setCategories(transformedData);
    } catch (err) {
      console.error('Error loading categories:', err);
      setError(err instanceof Error ? err.message : 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    AsyncStorage.removeItem('kitchenone_categories');
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  return { categories, loading, error, refresh };
};

// Utility to shuffle an array
function shuffleArray<T>(array: T[]): T[] {
  return array
    .map(value => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);
}

// Transform functions - optimized to only include necessary fields
const transformProduct = (raw: any): Product => {
  // Handle category which might be an array from Supabase
  const category = Array.isArray(raw.category) ? raw.category[0] : raw.category;
  
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description ?? '',
    base_price: raw.base_price,
    image_url: raw.image_url,
    is_available: raw.is_available,
    is_recommended: raw.is_recommended,
    created_at: raw.created_at ?? '',
    updated_at: raw.updated_at ?? '',
    gallery_image_urls: raw.gallery_image_urls ?? [],
    preparation_time_minutes: raw.preparation_time_minutes ?? undefined,
    allergens: raw.allergens ?? [],
    nutritional_info: raw.nutritional_info ?? undefined,
    category: category,
  };
};

const transformCategory = (raw: any): Category => ({
  id: raw.id,
  name: raw.name,
  description: raw.description ?? '',
  created_at: raw.created_at ?? '',
}); 