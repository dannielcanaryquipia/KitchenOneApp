import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { DeliveryAssignment, Rider, Order } from '../lib/types';

export const useDeliveryManagement = () => {
  const [deliveryAssignments, setDeliveryAssignments] = useState<DeliveryAssignment[]>([]);
  const [riders, setRiders] = useState<Rider[]>([]);
  const [availableRiders, setAvailableRiders] = useState<Rider[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDeliveryAssignments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('delivery_assignments')
        .select(`
          id,
          order_id,
          rider_id,
          assigned_at,
          picked_up_at,
          delivered_at,
          status,
          notes,
          rider:riders!rider_id(
            id,
            user_id,
            vehicle_number,
            is_available,
            current_location,
            user:user_id(
              id,
              user_metadata->>'username' as username,
              user_metadata->'full_name' as full_name,
              phone
            )
          ),
          order:orders!order_id(
            id,
            total_amount,
            status,
            created_at,
            delivery_address:delivery_address_id(
              id,
              full_address,
              label
            )
          )
        `)
        .order('assigned_at', { ascending: false });

      if (error) throw error;
      setDeliveryAssignments((data || []).map(transformDeliveryAssignment));
    } catch (err) {
      console.error('Error loading delivery assignments:', err);
      setError(err instanceof Error ? err.message : 'Failed to load delivery assignments');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRiders = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('riders')
        .select(`
          id,
          user_id,
          vehicle_number,
          is_available,
          current_location,
          created_at,
          updated_at,
          user:user_id(
            id,
            user_metadata->>'username' as username,
            user_metadata->'full_name' as full_name,
            phone
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const ridersData = (data || []).map(transformRider);
      setRiders(ridersData);
      setAvailableRiders(ridersData.filter(r => r.is_available));
    } catch (err) {
      console.error('Error loading riders:', err);
    }
  }, []);

  const assignDelivery = useCallback(async (
    orderId: string,
    riderId: string,
    notes?: string
  ) => {
    try {
      const { data, error } = await supabase
        .from('delivery_assignments')
        .insert({
          order_id: orderId,
          rider_id: riderId,
          status: 'Assigned',
          notes: notes || null
        })
        .select()
        .single();

      if (error) throw error;

      // Update order status to "Out for Delivery"
      await supabase
        .from('orders')
        .update({ 
          status: 'Out for Delivery',
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      // Reload data
      await loadDeliveryAssignments();
      await loadRiders();

      return data;
    } catch (err) {
      console.error('Error assigning delivery:', err);
      return null;
    }
  }, [loadDeliveryAssignments, loadRiders]);

  const updateDeliveryStatus = useCallback(async (
    assignmentId: string,
    status: 'Assigned' | 'Picked Up' | 'In Transit' | 'Delivered' | 'Failed',
    notes?: string
  ) => {
    try {
      const updateData: any = {
        status,
        updated_at: new Date().toISOString()
      };

      if (status === 'Picked Up') {
        updateData.picked_up_at = new Date().toISOString();
      } else if (status === 'Delivered') {
        updateData.delivered_at = new Date().toISOString();
      }

      if (notes) {
        updateData.notes = notes;
      }

      const { error } = await supabase
        .from('delivery_assignments')
        .update(updateData)
        .eq('id', assignmentId);

      if (error) throw error;

      // If delivered, update order status
      if (status === 'Delivered') {
        const assignment = deliveryAssignments.find(a => a.id === assignmentId);
        if (assignment) {
          await supabase
            .from('orders')
            .update({
              status: 'Delivered',
              actual_delivery_time: new Date().toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', assignment.order_id);
        }
      }

      // Reload data
      await loadDeliveryAssignments();

      return true;
    } catch (err) {
      console.error('Error updating delivery status:', err);
      return false;
    }
  }, [deliveryAssignments, loadDeliveryAssignments]);

  const createRider = useCallback(async (
    userId: string,
    vehicleNumber?: string
  ) => {
    try {
      const { data, error } = await supabase
        .from('riders')
        .insert({
          user_id: userId,
          vehicle_number: vehicleNumber || null,
          is_available: true
        })
        .select()
        .single();

      if (error) throw error;

      // Reload riders
      await loadRiders();

      return data;
    } catch (err) {
      console.error('Error creating rider:', err);
      return null;
    }
  }, [loadRiders]);

  const updateRiderAvailability = useCallback(async (
    riderId: string,
    isAvailable: boolean
  ) => {
    try {
      const { error } = await supabase
        .from('riders')
        .update({ 
          is_available: isAvailable,
          updated_at: new Date().toISOString()
        })
        .eq('id', riderId);

      if (error) throw error;

      // Reload riders
      await loadRiders();

      return true;
    } catch (err) {
      console.error('Error updating rider availability:', err);
      return false;
    }
  }, [loadRiders]);

  const updateRiderLocation = useCallback(async (
    riderId: string,
    location: { lat: number; lng: number }
  ) => {
    try {
      const { error } = await supabase
        .from('riders')
        .update({ 
          current_location: location,
          updated_at: new Date().toISOString()
        })
        .eq('id', riderId);

      if (error) throw error;

      return true;
    } catch (err) {
      console.error('Error updating rider location:', err);
      return false;
    }
  }, []);

  const refresh = useCallback(() => {
    loadDeliveryAssignments();
    loadRiders();
  }, [loadDeliveryAssignments, loadRiders]);

  useEffect(() => {
    loadDeliveryAssignments();
    loadRiders();
  }, [loadDeliveryAssignments, loadRiders]);

  return {
    deliveryAssignments,
    riders,
    availableRiders,
    loading,
    error,
    assignDelivery,
    updateDeliveryStatus,
    createRider,
    updateRiderAvailability,
    updateRiderLocation,
    refresh
  };
};

// Transform functions
const transformDeliveryAssignment = (raw: any): DeliveryAssignment => {
  // Handle case where rider might be an array (from the join)
  const rider = Array.isArray(raw.rider) ? raw.rider[0] : raw.rider;
  const order = Array.isArray(raw.order) ? raw.order[0] : raw.order;
  
  return {
    id: raw.id,
    order_id: raw.order_id,
    rider_id: raw.rider_id,
    assigned_at: raw.assigned_at,
    picked_up_at: raw.picked_up_at,
    delivered_at: raw.delivered_at,
    status: raw.status,
    notes: raw.notes,
    rider: rider ? transformRider(rider) : undefined,
    order: order ? {
      id: order.id,
      user_id: order.user_id || '',
      delivery_address_id: order.delivery_address_id || '',
      total_amount: order.total_amount,
      status: order.status,
      payment_status: order.payment_status || 'pending',
      created_at: order.created_at,
      updated_at: order.updated_at || new Date().toISOString(),
      delivery_address: order.delivery_address ? (Array.isArray(order.delivery_address) ? order.delivery_address[0] : order.delivery_address) : undefined
    } : undefined
  };
};

const transformRider = (raw: any): Rider => {
  // Handle case where user might be an array (from the join)
  const user = Array.isArray(raw.user) ? raw.user[0] : raw.user;
  
  return {
    id: raw.id,
    user_id: raw.user_id,
    vehicle_number: raw.vehicle_number,
    is_available: raw.is_available,
    current_location: raw.current_location,
    created_at: raw.created_at || new Date().toISOString(),
    updated_at: raw.updated_at || new Date().toISOString(),
    user: user
      ? {
          id: user.id,
          username: user.username || user.user_metadata?.username || 'Unknown',
          full_name: user.full_name || user.user_metadata?.full_name || 'Unknown',
          phone_number: user.phone || user.phone_number || '',
          role: user.role || 'customer',
          created_at: user.created_at || new Date().toISOString()
        }
      : undefined
  };
};
