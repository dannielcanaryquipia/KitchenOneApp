import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { AdminDashboard, ProductStock, Order } from '../lib/types';
import { useInventoryManagement } from './useInventoryManagement';
import { usePaymentManagement } from './usePaymentManagement';
import { useDeliveryManagement } from './useDeliveryManagement';

// Cache for dashboard data
const dashboardCache = new Map<string, { data: AdminDashboard, timestamp: number }>();
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes for dashboard data

export const useAdminDashboard = () => {
  const [dashboard, setDashboard] = useState<AdminDashboard>({
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
    lowStockProducts: [],
    recentOrders: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Use other management hooks
  const { lowStockProducts, inventory } = useInventoryManagement();
  const { transactions, pendingPayments } = usePaymentManagement();
  const { deliveryAssignments } = useDeliveryManagement();

  // Transform functions - optimized
  const transformProductStock = (raw: any): ProductStock => ({
    id: raw.id ?? '',
    product_id: raw.product_id ?? '',
    quantity: raw.quantity ?? 0,
    last_updated_at: raw.last_updated_at ?? '',
    product: Array.isArray(raw.product) ? raw.product[0] : raw.product,
  });

  const transformOrder = (raw: any): Order => ({
    id: raw.id,
    user_id: raw.user_id ?? '',
    delivery_address_id: raw.delivery_address_id ?? '',
    total_amount: raw.total_amount,
    status: raw.status,
    payment_status: raw.payment_status ?? '',
    payment_method: raw.payment_method ?? '',
    created_at: raw.created_at,
    updated_at: raw.updated_at ?? '',
    customer_notes: raw.customer_notes ?? '',
    admin_notes: raw.admin_notes ?? '',
    delivery_address: raw.delivery_address,
    user: Array.isArray(raw.profiles) ? raw.profiles[0] : raw.profiles,
    order_items: raw.order_items ?? [],
    payment_transactions: raw.payment_transactions ?? [],
  });

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Check cache first
      const cached = dashboardCache.get('dashboard');
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        setDashboard(cached.data);
        setLoading(false);
        return;
      }

      // Load all data in parallel for better performance
      const [
        ordersCountResult,
        pendingOrdersResult,
        revenueResult,
        lowStockResult,
        recentOrdersResult
      ] = await Promise.allSettled([
        // Total orders count
        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true }),
        
        // Pending orders count
        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'Pending'),
        
        // Total revenue
        supabase
          .from('orders')
          .select('total_amount')
          .eq('status', 'Delivered'),
        
        // Low stock products (quantity < 10)
        supabase
          .from('product_stock')
          .select(`
            id,
            product_id,
            quantity,
            last_updated_at,
            product:products(id, name)
          `)
          .lt('quantity', 10)
          .limit(5),
        
        // Recent orders query
        supabase
          .from('orders')
          .select(`
            id,
            total_amount,
            status,
            created_at,
            user_id
          `)
          .order('created_at', { ascending: false })
          .limit(5)
      ]);

      // Process results
      const totalOrders = ordersCountResult.status === 'fulfilled' ? ordersCountResult.value.count || 0 : 0;
      const pendingOrders = pendingOrdersResult.status === 'fulfilled' ? pendingOrdersResult.value.count || 0 : 0;
      
      console.log('Admin Dashboard: Total orders:', totalOrders);
      console.log('Admin Dashboard: Pending orders:', pendingOrders);
      
      const totalRevenue = revenueResult.status === 'fulfilled'
        ? (revenueResult.value.data || []).reduce((sum, order) => sum + (order.total_amount || 0), 0)
        : 0;
      
      const lowStockProducts = lowStockResult.status === 'fulfilled'
        ? (lowStockResult.value.data || []).map(transformProductStock)
        : [];
      
      // Fetch user profiles for recent orders
      let recentOrders: Order[] = [];
      if (recentOrdersResult.status === 'fulfilled') {
        const recentOrdersData = recentOrdersResult.value.data || [];
        if (recentOrdersData && recentOrdersData.length > 0) {
          const userIds = recentOrdersData.map(order => order.user_id);
          
          const { data: profilesData, error: profilesError } = await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', userIds);
          
          if (profilesError) {
            console.error('Admin Dashboard: Profiles error:', profilesError);
          }
          
          // Create a map of user_id to profile data
          const profilesMap = new Map();
          profilesData?.forEach(profile => {
            profilesMap.set(profile.id, profile);
          });
          
          // Combine orders with profile data
          recentOrders = recentOrdersData.map(order => ({
            ...order,
            profiles: profilesMap.get(order.user_id) || null
          })).map(transformOrder);
        }
      }

      console.log('Admin Dashboard: Recent orders:', recentOrders.length);
      recentOrders.forEach(order => {
        console.log('Admin Dashboard: Recent order:', order.id, order.status, order.user?.full_name);
      });

      const dashboardData: AdminDashboard = {
        totalOrders,
        pendingOrders,
        totalRevenue,
        lowStockProducts,
        recentOrders
      };

      // Cache the result
      dashboardCache.set('dashboard', {
        data: dashboardData,
        timestamp: Date.now()
      });

      setDashboard(dashboardData);
    } catch (err) {
      console.error('Error loading dashboard:', err);
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    // Clear cache to force refresh
    dashboardCache.clear();
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadDashboard();
  }, []);

  return {
    dashboard,
    loading,
    error,
    refresh
  };
}; 