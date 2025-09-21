import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { Order, OrderForm, OrderStatus } from '../lib/types';
import { useAuth } from './useAuth';

// Cache for storing fetched data
const orderCache = new Map<string, Order>();
const ordersListCache = new Map<string, { data: Order[], timestamp: number }>();
const CACHE_DURATION = 3 * 60 * 1000; // 3 minutes for orders (shorter than products)

// Debounce utility
const debounce = (func: Function, delay: number) => {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

export const useOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const { user } = useAuth();
  const abortControllerRef = useRef<AbortController | null>(null);

  const ITEMS_PER_PAGE = 8; // Reduced from 10 to minimize data transfer

  // Transform function to match Order type - optimized
  const transformOrder = (raw: any): Order => ({
    id: raw.id,
    user_id: raw.user_id ?? user?.id ?? '',
    delivery_address_id: raw.delivery_address_id ?? '',
    total_amount: raw.total_amount,
    status: raw.status,
    payment_status: raw.payment_status ?? '',
    payment_method: raw.payment_method ?? '',
    created_at: raw.created_at,
    updated_at: raw.updated_at ?? '',
    customer_notes: raw.customer_notes ?? '',
    admin_notes: raw.admin_notes ?? '',
    delivery_address: Array.isArray(raw.delivery_address) ? raw.delivery_address[0] : raw.delivery_address,
    order_items: raw.order_items ?? [],
    payment_transactions: raw.payment_transactions ?? [],
    user: raw.user ?? undefined,
  });

  const loadOrders = useCallback(async (reset = false) => {
    if (!user) return;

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
      const cacheKey = `orders_${user.id}_${currentPage}`;

      // Check cache first
      const cached = ordersListCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        if (reset) {
          setOrders(cached.data);
          setPage(0);
        } else {
          setOrders(prev => [...prev, ...cached.data]);
          setPage(currentPage + 1);
        }
        setHasMore(cached.data.length === ITEMS_PER_PAGE);
        setLoading(false);
        return;
      }

      // Optimized query: only fetch essential columns
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          status,
          payment_status,
          payment_method,
          created_at,
          delivery_address:addresses!inner(full_address)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .range(offset, offset + ITEMS_PER_PAGE - 1);

      if (error) throw error;

      const transformedData = (data || []).map(transformOrder);

      // Cache the result
      ordersListCache.set(cacheKey, {
        data: transformedData,
        timestamp: Date.now()
      });

      if (reset) {
        setOrders(transformedData);
        setPage(0);
      } else {
        setOrders(prev => [...prev, ...transformedData]);
        setPage(currentPage + 1);
      }

      setHasMore((data?.length || 0) === ITEMS_PER_PAGE);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error('Error loading orders:', err);
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [user, page]);

  const getOrderById = useCallback(async (orderId: string): Promise<Order | null> => {
    try {
      // Check cache first
      const cached = orderCache.get(orderId);
      if (cached) {
        return cached;
      }

      // Optimized query: only fetch what's needed for order details
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          total_amount,
          status,
          payment_status,
          payment_method,
          customer_notes,
          created_at,
          updated_at,
          delivery_address:addresses!inner(full_address),
          order_items(
            id,
            quantity,
            unit_price,
            customization_details,
            product:products(id, name, image_url)
          )
        `)
        .eq('id', orderId)
        .single();

      if (error) throw error;
      
      const transformed = data ? transformOrder(data) : null;
      
      // Cache the result
      if (transformed) {
        orderCache.set(orderId, transformed);
      }
      
      return transformed;
    } catch (err) {
      console.error('Error getting order:', err);
      return null;
    }
  }, []);

  const createOrder = async (orderData: OrderForm, cartItems: any[]) => {
    if (!user) throw new Error('User not authenticated');

    try {
      setLoading(true);
      setError(null);

      const totalAmount = cartItems.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);

      // Create order with minimal data
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          delivery_address_id: orderData.delivery_address_id,
          total_amount: totalAmount,
          payment_method: orderData.payment_method,
          customer_notes: orderData.customer_notes,
          status: 'Pending',
          payment_status: 'Pending'
        })
        .select('id, total_amount, status')
        .single();

      if (orderError) throw orderError;

      // Create order items with minimal data
      const orderItems = cartItems.map(item => ({
        order_id: order.id,
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        customization_details: item.customization,
        pizza_option_id: item.customization?.pizza_option_id
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Create payment transaction with minimal data
      const { error: paymentError } = await supabase
        .from('payment_transactions')
        .insert({
          order_id: order.id,
          amount: totalAmount,
          payment_method: orderData.payment_method,
          status: 'Pending'
        });

      if (paymentError) throw paymentError;

      // Clear cache to force refresh
      ordersListCache.clear();
      orderCache.clear();

      // Refresh orders list
      await loadOrders(true);

      return order;
    } catch (err) {
      console.error('Error creating order:', err);
      setError(err instanceof Error ? err.message : 'Failed to create order');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus, adminNotes?: string) => {
    try {
      setLoading(true);
      setError(null);

      const updateData: any = { status };
      if (adminNotes) updateData.admin_notes = adminNotes;

      const { error } = await supabase
        .from('orders')
        .update(updateData)
        .eq('id', orderId);

      if (error) throw error;

      // Add order note with minimal data
      await supabase
        .from('order_notes')
        .insert({
          order_id: orderId,
          note: `Order status updated to ${status}`,
          added_by: user?.id || '',
          note_type: 'status_update'
        });

      // Clear cache to force refresh
      orderCache.delete(orderId);
      ordersListCache.clear();

      // Update local state
      setOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { ...order, status } 
            : order
        )
      );
    } catch (err) {
      console.error('Error updating order status:', err);
      setError(err instanceof Error ? err.message : 'Failed to update order status');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async (orderId: string) => {
    try {
      setLoading(true);
      setError(null);

      const { error } = await supabase
        .from('orders')
        .update({ status: 'Cancelled' })
        .eq('id', orderId);

      if (error) throw error;

      // Add order note with minimal data
      await supabase
        .from('order_notes')
        .insert({
          order_id: orderId,
          note: 'Order cancelled by customer',
          added_by: user?.id || '',
          note_type: 'customer_note'
        });

      // Clear cache to force refresh
      orderCache.delete(orderId);
      ordersListCache.clear();

      // Update local state
      setOrders(prev => 
        prev.map(order => 
          order.id === orderId 
            ? { ...order, status: 'Cancelled' } 
            : order
        )
      );
    } catch (err) {
      console.error('Error cancelling order:', err);
      setError(err instanceof Error ? err.message : 'Failed to cancel order');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loadMore = useCallback(() => {
    if (!loading && hasMore) {
      loadOrders(false);
    }
  }, [loading, hasMore, loadOrders]);

  // Debounced refresh function
  const debouncedRefresh = useCallback(
    debounce(() => loadOrders(true), 300),
    [loadOrders]
  );

  useEffect(() => {
    if (user) {
      loadOrders(true);
    }
  }, [user]);

  // Clear cache when component unmounts
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    orders,
    loading,
    error,
    hasMore,
    createOrder,
    updateOrderStatus,
    cancelOrder,
    getOrderById,
    loadMore,
    refresh: debouncedRefresh
  };
}; 