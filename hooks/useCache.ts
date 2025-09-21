import { useCallback } from 'react';

// Global cache management
const globalCache = new Map<string, { data: any, timestamp: number }>();
const CACHE_DURATIONS = {
  PRODUCTS: 5 * 60 * 1000, // 5 minutes
  ORDERS: 3 * 60 * 1000,   // 3 minutes
  DASHBOARD: 2 * 60 * 1000, // 2 minutes
  CATEGORIES: 10 * 60 * 1000, // 10 minutes
  USER_DATA: 1 * 60 * 1000, // 1 minute
} as const;

export const useCache = () => {
  const get = useCallback((key: string) => {
    const cached = globalCache.get(key);
    if (!cached) return null;
    
    const duration = getCacheDuration(key);
    if (Date.now() - cached.timestamp > duration) {
      globalCache.delete(key);
      return null;
    }
    
    return cached.data;
  }, []);

  const set = useCallback((key: string, data: any) => {
    globalCache.set(key, {
      data,
      timestamp: Date.now()
    });
  }, []);

  const clear = useCallback((pattern?: string) => {
    if (pattern) {
      // Clear cache entries matching pattern
      for (const key of globalCache.keys()) {
        if (key.includes(pattern)) {
          globalCache.delete(key);
        }
      }
    } else {
      // Clear all cache
      globalCache.clear();
    }
  }, []);

  const clearExpired = useCallback(() => {
    const now = Date.now();
    for (const [key, value] of globalCache.entries()) {
      const duration = getCacheDuration(key);
      if (now - value.timestamp > duration) {
        globalCache.delete(key);
      }
    }
  }, []);

  const getCacheDuration = (key: string): number => {
    if (key.includes('product')) return CACHE_DURATIONS.PRODUCTS;
    if (key.includes('order')) return CACHE_DURATIONS.ORDERS;
    if (key.includes('dashboard')) return CACHE_DURATIONS.DASHBOARD;
    if (key.includes('category')) return CACHE_DURATIONS.CATEGORIES;
    if (key.includes('user')) return CACHE_DURATIONS.USER_DATA;
    return CACHE_DURATIONS.PRODUCTS; // default
  };

  return {
    get,
    set,
    clear,
    clearExpired,
    getCacheDuration
  };
};

// Cache keys for consistent usage
export const CACHE_KEYS = {
  PRODUCTS: (page: number) => `products_${page}`,
  PRODUCT: (id: string) => `product_${id}`,
  CATEGORIES: 'categories',
  ORDERS: (userId: string, page: number) => `orders_${userId}_${page}`,
  ORDER: (id: string) => `order_${id}`,
  DASHBOARD: 'dashboard',
  FEATURED_PRODUCTS: 'featured_products',
  RECOMMENDATIONS: (userId: string) => `recommendations_${userId}`,
  CATEGORY_PRODUCTS: (categoryId: string, page: number) => `category_${categoryId}_${page}`,
} as const; 