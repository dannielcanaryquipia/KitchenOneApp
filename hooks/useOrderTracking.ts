import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Order, OrderStatus, OrderNote } from '../lib/types';

export const useOrderTracking = (orderId?: string) => {
  const [order, setOrder] = useState<Order | null>(null);
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [orderNotes, setOrderNotes] = useState<OrderNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrderDetails = useCallback(async () => {
    if (!orderId) return;

    try {
      setLoading(true);
      setError(null);

      // Load order with all related data
      const { data: orderData, error: orderError } = await supabase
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
            created_at
          )
        `)
        .eq('id', orderId)
        .single();

      if (orderError) throw orderError;

      // Load order status history
      const { data: historyData, error: historyError } = await supabase
        .from('order_status_history')
        .select(`
          id,
          order_id,
          status,
          changed_by,
          notes,
          created_at,
          changed_by_user:profiles(
            id,
            username,
            full_name
          )
        `)
        .eq('order_id', orderId)
        .order('created_at', { ascending: true });

      if (historyError) {
        console.error('Error loading order history:', historyError);
      }

      // Load order notes
      const { data: notesData, error: notesError } = await supabase
        .from('order_notes')
        .select(`
          id,
          order_id,
          note,
          added_by,
          note_type,
          created_at,
          added_by_user:profiles(
            id,
            username,
            full_name
          )
        `)
        .eq('order_id', orderId)
        .order('created_at', { ascending: false });

      if (notesError) {
        console.error('Error loading order notes:', notesError);
      }

      setOrder(transformOrder(orderData));
      setOrderHistory(historyData || []);
      setOrderNotes((notesData || []).map(transformOrderNote));
    } catch (err) {
      console.error('Error loading order details:', err);
      setError(err instanceof Error ? err.message : 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  const updateOrderStatus = useCallback(async (newStatus: OrderStatus, notes?: string) => {
    if (!orderId) return false;

    try {
      // Update order status
      const { error: updateError } = await supabase
        .from('orders')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (updateError) throw updateError;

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

      // Reload order details
      await loadOrderDetails();

      return true;
    } catch (err) {
      console.error('Error updating order status:', err);
      return false;
    }
  }, [orderId, loadOrderDetails]);

  const addOrderNote = useCallback(async (note: string, noteType: 'status_update' | 'payment_note' | 'delivery_note' | 'customer_note' | 'general' = 'general') => {
    if (!orderId) return false;

    try {
      const { error } = await supabase
        .from('order_notes')
        .insert({
          order_id: orderId,
          note,
          note_type: noteType
        });

      if (error) throw error;

      // Reload order details
      await loadOrderDetails();

      return true;
    } catch (err) {
      console.error('Error adding order note:', err);
      return false;
    }
  }, [orderId, loadOrderDetails]);

  const updateOrderNotes = useCallback(async (adminNotes: string) => {
    if (!orderId) return false;

    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          admin_notes: adminNotes,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) throw error;

      // Reload order details
      await loadOrderDetails();

      return true;
    } catch (err) {
      console.error('Error updating order notes:', err);
      return false;
    }
  }, [orderId, loadOrderDetails]);

  const refresh = useCallback(() => {
    loadOrderDetails();
  }, [loadOrderDetails]);

  useEffect(() => {
    if (orderId) {
      loadOrderDetails();
    }
  }, [orderId, loadOrderDetails]);

  return {
    order,
    orderHistory,
    orderNotes,
    loading,
    error,
    updateOrderStatus,
    addOrderNote,
    updateOrderNotes,
    refresh
  };
};

// Transform functions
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
  delivery_assignment: undefined,
  payment_transactions: raw.payment_transactions || []
});

const transformOrderNote = (raw: any): OrderNote => ({
  id: raw.id,
  order_id: raw.order_id,
  note: raw.note,
  added_by: raw.added_by,
  note_type: raw.note_type,
  created_at: raw.created_at,
  added_by_user: Array.isArray(raw.added_by_user) ? raw.added_by_user[0] : raw.added_by_user
});
