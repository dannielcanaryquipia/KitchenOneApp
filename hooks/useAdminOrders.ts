import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Order, OrderStatus, PaymentStatus } from '../lib/types';
import { useOrderTracking } from './useOrderTracking';
import { usePaymentManagement } from './usePaymentManagement';
import { useDeliveryManagement } from './useDeliveryManagement';

export const useAdminOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const ITEMS_PER_PAGE = 20;

  // Use other hooks
  const { verifyPayment, markAsPaid, processRefund } = usePaymentManagement();
  const { assignDelivery, updateDeliveryStatus: updateDeliveryStatusFromHook } = useDeliveryManagement();

  const loadOrders = useCallback(async (reset = false, filters?: {
    status?: OrderStatus;
    payment_status?: PaymentStatus;
    date_from?: string;
    date_to?: string;
  }) => {
    try {
      setLoading(true);
      setError(null);

      const currentPage = reset ? 0 : page;
      const offset = currentPage * ITEMS_PER_PAGE;

      let query = supabase
        .from('orders')
        .select(`
          id,
          user_id,
          delivery_address_id,
          total_amount,
          status,
          payment_method,
          payment_status,
          order_notes,
          created_at,
          updated_at,
          proof_of_payment_url,
          estimated_delivery_time,
          actual_delivery_time,
          customer_notes,
          admin_notes,
          delivery_address:addresses(
            id,
            label,
            full_address,
            is_default
          ),
          user:profiles(
            id,
            username,
            full_name,
            phone_number
          ),
          order_items:order_items(
            id,
            product_id,
            quantity,
            unit_price,
            customization_details,
            selected_size,
            product:products(
              id,
              name,
              description,
              base_price,
              image_url
            )
          ),
          payment_transactions:payment_transactions(
            id,
            amount,
            payment_method,
            status,
            transaction_reference,
            proof_of_payment_url,
            created_at
          ),
          delivery_assignment:delivery_assignments(
            id,
            rider_id,
            status,
            assigned_at,
            picked_up_at,
            delivered_at,
            rider:riders(
              id,
              user_id,
              vehicle_number,
              user:profiles(
                id,
                username,
                full_name
              )
            )
          )
        `)
        .order('created_at', { ascending: false })
        .range(offset, offset + ITEMS_PER_PAGE - 1);

      // Apply filters
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }
      if (filters?.payment_status) {
        query = query.eq('payment_status', filters.payment_status);
      }
      if (filters?.date_from) {
        query = query.gte('created_at', filters.date_from);
      }
      if (filters?.date_to) {
        query = query.lte('created_at', filters.date_to);
      }

      const { data, error } = await query;

      if (error) throw error;

      const transformedData = (data || []).map(transformOrder);

      if (reset) {
        setOrders(transformedData);
        setPage(0);
      } else {
        setOrders(prev => [...prev, ...transformedData]);
        setPage(currentPage + 1);
      }

      setHasMore((data?.length || 0) === ITEMS_PER_PAGE);
    } catch (err) {
      console.error('Error loading orders:', err);
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, [page]);

  const updateOrderStatus = useCallback(async (
    orderId: string,
    newStatus: OrderStatus,
    notes?: string
  ) => {
    try {
      // Update order status
      const { error } = await supabase
        .from('orders')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) throw error;

      // Add to status history
      const { error: historyError } = await supabase
        .from('order_status_history')
        .insert({
          order_id: orderId,
          status: newStatus,
          notes: notes || null
        });

      if (historyError) {
        console.error('Error adding to status history:', historyError);
      }

      // Reload orders
      await loadOrders(true);

      return true;
    } catch (err) {
      console.error('Error updating order status:', err);
      return false;
    }
  }, [loadOrders]);

  const updateOrderNotes = useCallback(async (
    orderId: string,
    adminNotes: string
  ) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({
          admin_notes: adminNotes,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) throw error;

      // Reload orders
      await loadOrders(true);

      return true;
    } catch (err) {
      console.error('Error updating order notes:', err);
      return false;
    }
  }, [loadOrders]);

  const addOrderNote = useCallback(async (
    orderId: string,
    note: string,
    noteType: 'status_update' | 'payment_note' | 'delivery_note' | 'customer_note' | 'general' = 'general'
  ) => {
    try {
      const { error } = await supabase
        .from('order_notes')
        .insert({
          order_id: orderId,
          note,
          note_type: noteType
        });

      if (error) throw error;

      // Reload orders
      await loadOrders(true);

      return true;
    } catch (err) {
      console.error('Error adding order note:', err);
      return false;
    }
  }, [loadOrders]);

  const verifyOrderPayment = useCallback(async (
    orderId: string,
    isApproved: boolean
  ) => {
    try {
      // Find payment transaction
      const { data: paymentData, error: paymentError } = await supabase
        .from('payment_transactions')
        .select('id')
        .eq('order_id', orderId)
        .eq('status', 'Pending')
        .single();

      if (paymentError) throw paymentError;

      // Verify payment
      const success = await verifyPayment(paymentData.id, 'admin', isApproved);
      
      if (success) {
        // Reload orders
        await loadOrders(true);
      }

      return success;
    } catch (err) {
      console.error('Error verifying order payment:', err);
      return false;
    }
  }, [verifyPayment, loadOrders]);

  const markOrderAsPaid = useCallback(async (orderId: string) => {
    try {
      // Find payment transaction
      const { data: paymentData, error: paymentError } = await supabase
        .from('payment_transactions')
        .select('id')
        .eq('order_id', orderId)
        .eq('status', 'Verified')
        .single();

      if (paymentError) throw paymentError;

      // Mark as paid
      const success = await markAsPaid(paymentData.id);
      
      if (success) {
        // Reload orders
        await loadOrders(true);
      }

      return success;
    } catch (err) {
      console.error('Error marking order as paid:', err);
      return false;
    }
  }, [markAsPaid, loadOrders]);

  const processOrderRefund = useCallback(async (
    orderId: string,
    refundAmount: number,
    reason: string
  ) => {
    try {
      // Find payment transaction
      const { data: paymentData, error: paymentError } = await supabase
        .from('payment_transactions')
        .select('id')
        .eq('order_id', orderId)
        .eq('status', 'Paid')
        .single();

      if (paymentError) throw paymentError;

      // Process refund
      const success = await processRefund(paymentData.id, refundAmount, reason);
      
      if (success) {
        // Reload orders
        await loadOrders(true);
      }

      return success;
    } catch (err) {
      console.error('Error processing order refund:', err);
      return false;
    }
  }, [processRefund, loadOrders]);

  const assignOrderToDelivery = useCallback(async (
    orderId: string,
    riderId: string,
    notes?: string
  ) => {
    try {
      const success = await assignDelivery(orderId, riderId, notes);
      
      if (success) {
        // Reload orders
        await loadOrders(true);
      }

      return success;
    } catch (err) {
      console.error('Error assigning order to delivery:', err);
      return false;
    }
  }, [assignDelivery, loadOrders]);

  const updateDeliveryStatus = useCallback(async (
    orderId: string,
    status: 'Assigned' | 'Picked Up' | 'In Transit' | 'Delivered' | 'Failed',
    notes?: string
  ) => {
    return updateDeliveryStatusFromHook(orderId, status, notes);
  }, [updateDeliveryStatusFromHook]);

  const getOrderStats = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('status, payment_status, total_amount, created_at');

      if (error) throw error;

      const stats = {
        totalOrders: data?.length || 0,
        pendingOrders: data?.filter(o => o.status === 'Pending').length || 0,
        preparingOrders: data?.filter(o => o.status === 'Preparing').length || 0,
        readyOrders: data?.filter(o => o.status === 'Ready for Pickup').length || 0,
        outForDelivery: data?.filter(o => o.status === 'Out for Delivery').length || 0,
        deliveredOrders: data?.filter(o => o.status === 'Delivered').length || 0,
        cancelledOrders: data?.filter(o => o.status === 'Cancelled').length || 0,
        totalRevenue: data?.filter(o => o.status === 'Delivered').reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0,
        pendingPayments: data?.filter(o => o.payment_status === 'Pending').length || 0,
        verifiedPayments: data?.filter(o => o.payment_status === 'Verified').length || 0,
        paidPayments: data?.filter(o => o.payment_status === 'Paid').length || 0
      };

      return stats;
    } catch (err) {
      console.error('Error getting order stats:', err);
      return null;
    }
  }, []);

  const refresh = useCallback(() => {
    loadOrders(true);
  }, [loadOrders]);

  useEffect(() => {
    loadOrders(true);
  }, [loadOrders]);

  return {
    orders,
    loading,
    error,
    hasMore,
    loadMore: () => loadOrders(false),
    loadOrders: (filters?: any) => loadOrders(true, filters),
    updateOrderStatus,
    updateOrderNotes,
    addOrderNote,
    verifyOrderPayment,
    markOrderAsPaid,
    processOrderRefund,
    assignOrderToDelivery,
    updateDeliveryStatus,
    getOrderStats,
    refresh
  };
};

// Transform function
const transformOrder = (raw: any): Order => ({
  id: raw.id,
  user_id: raw.user_id,
  delivery_address_id: raw.delivery_address_id,
  total_amount: raw.total_amount,
  status: raw.status,
  payment_method: raw.payment_method,
  payment_status: raw.payment_status,
  order_notes: raw.order_notes,
  created_at: raw.created_at,
  updated_at: raw.updated_at,
  proof_of_payment_url: raw.proof_of_payment_url,
  estimated_delivery_time: raw.estimated_delivery_time,
  actual_delivery_time: raw.actual_delivery_time,
  customer_notes: raw.customer_notes,
  admin_notes: raw.admin_notes,
  delivery_address: Array.isArray(raw.delivery_address) ? raw.delivery_address[0] : raw.delivery_address,
  user: Array.isArray(raw.user) ? raw.user[0] : raw.user,
  order_items: raw.order_items || [],
  delivery_assignment: Array.isArray(raw.delivery_assignment) ? raw.delivery_assignment[0] : raw.delivery_assignment,
  payment_transactions: raw.payment_transactions || []
});
