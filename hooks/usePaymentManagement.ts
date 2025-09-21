import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { PaymentTransaction, Order } from '../lib/types';

export const usePaymentManagement = () => {
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTransactions = useCallback(async (limit = 50) => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('payment_transactions')
        .select(`
          id,
          order_id,
          amount,
          payment_method,
          status,
          transaction_reference,
          proof_of_payment_url,
          verified_by,
          verified_at,
          created_at,
          updated_at,
          verified_by_user:verified_by(
            id,
            user_metadata->>'username' as username,
            user_metadata->'full_name' as full_name
          ),
          order:orders(
            id,
            total_amount,
            status,
            user_id,
            user:user_id(
              id,
              user_metadata->>'username' as username,
              user_metadata->'full_name' as full_name
            )
          )
        `)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      setTransactions((data || []).map(transformPaymentTransaction));
    } catch (err) {
      console.error('Error loading payment transactions:', err);
      setError(err instanceof Error ? err.message : 'Failed to load payment transactions');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPendingPayments = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .select(`
          id,
          order_id,
          amount,
          payment_method,
          status,
          transaction_reference,
          proof_of_payment_url,
          verified_by,
          verified_at,
          created_at,
          updated_at,
          order:orders(
            id,
            total_amount,
            status,
            user_id,
            user:profiles(
              id,
              username,
              full_name
            )
          )
        `)
        .eq('status', 'Pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPendingPayments((data || []).map(transformPaymentTransaction));
    } catch (err) {
      console.error('Error loading pending payments:', err);
    }
  }, []);

  const createPaymentTransaction = useCallback(async (
    orderId: string,
    amount: number,
    paymentMethod: string,
    transactionReference?: string,
    proofOfPaymentUrl?: string
  ) => {
    try {
      const { data, error } = await supabase
        .from('payment_transactions')
        .insert({
          order_id: orderId,
          amount: amount,
          payment_method: paymentMethod,
          status: 'Pending',
          transaction_reference: transactionReference || null,
          proof_of_payment_url: proofOfPaymentUrl || null
        })
        .select()
        .single();

      if (error) throw error;

      // Reload data
      await loadTransactions();
      await loadPendingPayments();

      return data;
    } catch (err) {
      console.error('Error creating payment transaction:', err);
      return null;
    }
  }, [loadTransactions, loadPendingPayments]);

  const verifyPayment = useCallback(async (
    transactionId: string,
    verifiedBy: string,
    isApproved: boolean
  ) => {
    try {
      const { error } = await supabase
        .from('payment_transactions')
        .update({
          status: isApproved ? 'Verified' : 'Failed',
          verified_by: verifiedBy,
          verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', transactionId);

      if (error) throw error;

      // If approved, update order payment status
      if (isApproved) {
        const transaction = transactions.find(t => t.id === transactionId);
        if (transaction) {
          await supabase
            .from('orders')
            .update({ 
              payment_status: 'Verified',
              updated_at: new Date().toISOString()
            })
            .eq('id', transaction.order_id);
        }
      }

      // Reload data
      await loadTransactions();
      await loadPendingPayments();

      return true;
    } catch (err) {
      console.error('Error verifying payment:', err);
      return false;
    }
  }, [transactions, loadTransactions, loadPendingPayments]);

  const markAsPaid = useCallback(async (transactionId: string) => {
    try {
      const { error } = await supabase
        .from('payment_transactions')
        .update({
          status: 'Paid',
          updated_at: new Date().toISOString()
        })
        .eq('id', transactionId);

      if (error) throw error;

      // Update order payment status
      const transaction = transactions.find(t => t.id === transactionId);
      if (transaction) {
        await supabase
          .from('orders')
          .update({ 
            payment_status: 'Paid',
            updated_at: new Date().toISOString()
          })
          .eq('id', transaction.order_id);
      }

      // Reload data
      await loadTransactions();
      await loadPendingPayments();

      return true;
    } catch (err) {
      console.error('Error marking payment as paid:', err);
      return false;
    }
  }, [transactions, loadTransactions, loadPendingPayments]);

  const processRefund = useCallback(async (
    transactionId: string,
    refundAmount: number,
    reason: string
  ) => {
    try {
      // Create refund transaction
      const { error: refundError } = await supabase
        .from('payment_transactions')
        .insert({
          order_id: transactions.find(t => t.id === transactionId)?.order_id,
          amount: -refundAmount,
          payment_method: 'Refund',
          status: 'Refunded',
          transaction_reference: `REFUND-${Date.now()}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (refundError) throw refundError;

      // Update original transaction
      const { error: updateError } = await supabase
        .from('payment_transactions')
        .update({
          status: 'Refunded',
          updated_at: new Date().toISOString()
        })
        .eq('id', transactionId);

      if (updateError) throw updateError;

      // Update order payment status
      const transaction = transactions.find(t => t.id === transactionId);
      if (transaction) {
        await supabase
          .from('orders')
          .update({ 
            payment_status: 'Refunded',
            updated_at: new Date().toISOString()
          })
          .eq('id', transaction.order_id);
      }

      // Reload data
      await loadTransactions();
      await loadPendingPayments();

      return true;
    } catch (err) {
      console.error('Error processing refund:', err);
      return false;
    }
  }, [transactions, loadTransactions, loadPendingPayments]);

  const getPaymentSummary = useCallback(async (dateFrom?: string, dateTo?: string) => {
    try {
      let query = supabase
        .from('payment_transactions')
        .select('amount, status, created_at');

      if (dateFrom) {
        query = query.gte('created_at', dateFrom);
      }
      if (dateTo) {
        query = query.lte('created_at', dateTo);
      }

      const { data, error } = await query;

      if (error) throw error;

      const summary = {
        totalTransactions: data?.length || 0,
        totalAmount: data?.reduce((sum, t) => sum + (t.amount || 0), 0) || 0,
        verifiedAmount: data?.filter(t => t.status === 'Verified').reduce((sum, t) => sum + (t.amount || 0), 0) || 0,
        paidAmount: data?.filter(t => t.status === 'Paid').reduce((sum, t) => sum + (t.amount || 0), 0) || 0,
        pendingAmount: data?.filter(t => t.status === 'Pending').reduce((sum, t) => sum + (t.amount || 0), 0) || 0,
        refundedAmount: data?.filter(t => t.status === 'Refunded').reduce((sum, t) => sum + Math.abs(t.amount || 0), 0) || 0
      };

      return summary;
    } catch (err) {
      console.error('Error getting payment summary:', err);
      return null;
    }
  }, []);

  const refresh = useCallback(() => {
    loadTransactions();
    loadPendingPayments();
  }, [loadTransactions, loadPendingPayments]);

  useEffect(() => {
    loadTransactions();
    loadPendingPayments();
  }, [loadTransactions, loadPendingPayments]);

  return {
    transactions,
    pendingPayments,
    loading,
    error,
    createPaymentTransaction,
    verifyPayment,
    markAsPaid,
    processRefund,
    getPaymentSummary,
    refresh
  };
};

// Transform function
const transformPaymentTransaction = (raw: any): PaymentTransaction => ({
  id: raw.id,
  order_id: raw.order_id,
  amount: raw.amount,
  payment_method: raw.payment_method,
  status: raw.status,
  transaction_reference: raw.transaction_reference,
  proof_of_payment_url: raw.proof_of_payment_url,
  verified_by: raw.verified_by,
  verified_at: raw.verified_at,
  created_at: raw.created_at,
  updated_at: raw.updated_at,
  verified_by_user: Array.isArray(raw.verified_by_user) ? raw.verified_by_user[0] : raw.verified_by_user
});
