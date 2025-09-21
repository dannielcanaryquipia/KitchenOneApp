import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { ProductStock, InventoryTransaction, Product } from '../lib/types';

export const useInventoryManagement = () => {
  const [inventory, setInventory] = useState<ProductStock[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<ProductStock[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('product_stock')
        .select(`
          id,
          product_id,
          quantity,
          last_updated_at,
          product:products(
            id,
            name,
            description,
            base_price,
            image_url,
            is_available,
            category:categories(id, name)
          )
        `)
        .order('last_updated_at', { ascending: false });

      if (error) throw error;
      
      const inventoryData = (data || []).map(transformProductStock);
      setInventory(inventoryData);
      setLowStockProducts(inventoryData.filter(item => item.quantity < 10));
    } catch (err) {
      console.error('Error loading inventory:', err);
      setError(err instanceof Error ? err.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTransactions = useCallback(async (limit = 50) => {
    try {
      const { data, error } = await supabase
        .from('inventory_transactions')
        .select(`
          id,
          product_id,
          transaction_type,
          quantity,
          reason,
          performed_by,
          created_at,
          product:products(
            id,
            name,
            description
          ),
          performed_by_user:profiles(
            id,
            username,
            full_name
          )
        `)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      setTransactions((data || []).map(transformInventoryTransaction));
    } catch (err) {
      console.error('Error loading transactions:', err);
    }
  }, []);

  const updateStock = useCallback(async (
    productId: string,
    newQuantity: number,
    reason: string,
    performedBy: string
  ) => {
    try {
      // Get current stock
      const { data: currentStock, error: fetchError } = await supabase
        .from('product_stock')
        .select('quantity')
        .eq('product_id', productId)
        .single();

      if (fetchError) throw fetchError;

      const currentQuantity = currentStock?.quantity || 0;
      const quantityChange = newQuantity - currentQuantity;
      const transactionType = quantityChange > 0 ? 'IN' : quantityChange < 0 ? 'OUT' : 'ADJUSTMENT';

      // Update stock
      const { error: updateError } = await supabase
        .from('product_stock')
        .upsert({
          product_id: productId,
          quantity: newQuantity,
          last_updated_at: new Date().toISOString()
        });

      if (updateError) throw updateError;

      // Record transaction
      const { error: transactionError } = await supabase
        .from('inventory_transactions')
        .insert({
          product_id: productId,
          transaction_type: transactionType,
          quantity: Math.abs(quantityChange),
          reason: reason,
          performed_by: performedBy
        });

      if (transactionError) throw transactionError;

      // Reload data
      await loadInventory();
      await loadTransactions();

      return true;
    } catch (err) {
      console.error('Error updating stock:', err);
      return false;
    }
  }, [loadInventory, loadTransactions]);

  const addStock = useCallback(async (
    productId: string,
    quantity: number,
    reason: string,
    performedBy: string
  ) => {
    try {
      // Get current stock
      const { data: currentStock, error: fetchError } = await supabase
        .from('product_stock')
        .select('quantity')
        .eq('product_id', productId)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

      const currentQuantity = currentStock?.quantity || 0;
      const newQuantity = currentQuantity + quantity;

      // Update stock
      const { error: updateError } = await supabase
        .from('product_stock')
        .upsert({
          product_id: productId,
          quantity: newQuantity,
          last_updated_at: new Date().toISOString()
        });

      if (updateError) throw updateError;

      // Record transaction
      const { error: transactionError } = await supabase
        .from('inventory_transactions')
        .insert({
          product_id: productId,
          transaction_type: 'IN',
          quantity: quantity,
          reason: reason,
          performed_by: performedBy
        });

      if (transactionError) throw transactionError;

      // Reload data
      await loadInventory();
      await loadTransactions();

      return true;
    } catch (err) {
      console.error('Error adding stock:', err);
      return false;
    }
  }, [loadInventory, loadTransactions]);

  const removeStock = useCallback(async (
    productId: string,
    quantity: number,
    reason: string,
    performedBy: string
  ) => {
    try {
      // Get current stock
      const { data: currentStock, error: fetchError } = await supabase
        .from('product_stock')
        .select('quantity')
        .eq('product_id', productId)
        .single();

      if (fetchError) throw fetchError;

      const currentQuantity = currentStock?.quantity || 0;
      const newQuantity = Math.max(0, currentQuantity - quantity);

      // Update stock
      const { error: updateError } = await supabase
        .from('product_stock')
        .upsert({
          product_id: productId,
          quantity: newQuantity,
          last_updated_at: new Date().toISOString()
        });

      if (updateError) throw updateError;

      // Record transaction
      const { error: transactionError } = await supabase
        .from('inventory_transactions')
        .insert({
          product_id: productId,
          transaction_type: 'OUT',
          quantity: quantity,
          reason: reason,
          performed_by: performedBy
        });

      if (transactionError) throw transactionError;

      // Reload data
      await loadInventory();
      await loadTransactions();

      return true;
    } catch (err) {
      console.error('Error removing stock:', err);
      return false;
    }
  }, [loadInventory, loadTransactions]);

  const createProductStock = useCallback(async (
    productId: string,
    initialQuantity: number,
    performedBy: string
  ) => {
    try {
      // Create stock record
      const { error: stockError } = await supabase
        .from('product_stock')
        .insert({
          product_id: productId,
          quantity: initialQuantity,
          last_updated_at: new Date().toISOString()
        });

      if (stockError) throw stockError;

      // Record transaction
      const { error: transactionError } = await supabase
        .from('inventory_transactions')
        .insert({
          product_id: productId,
          transaction_type: 'IN',
          quantity: initialQuantity,
          reason: 'Initial stock setup',
          performed_by: performedBy
        });

      if (transactionError) throw transactionError;

      // Reload data
      await loadInventory();
      await loadTransactions();

      return true;
    } catch (err) {
      console.error('Error creating product stock:', err);
      return false;
    }
  }, [loadInventory, loadTransactions]);

  const getStockHistory = useCallback(async (productId: string) => {
    try {
      const { data, error } = await supabase
        .from('inventory_transactions')
        .select(`
          id,
          transaction_type,
          quantity,
          reason,
          performed_by,
          created_at,
          performed_by_user:profiles(
            id,
            username,
            full_name
          )
        `)
        .eq('product_id', productId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map(transformInventoryTransaction);
    } catch (err) {
      console.error('Error loading stock history:', err);
      return [];
    }
  }, []);

  const refresh = useCallback(() => {
    loadInventory();
    loadTransactions();
  }, [loadInventory, loadTransactions]);

  useEffect(() => {
    loadInventory();
    loadTransactions();
  }, [loadInventory, loadTransactions]);

  return {
    inventory,
    transactions,
    lowStockProducts,
    loading,
    error,
    updateStock,
    addStock,
    removeStock,
    createProductStock,
    getStockHistory,
    refresh
  };
};

// Transform functions
const transformProductStock = (raw: any): ProductStock => ({
  id: raw.id,
  product_id: raw.product_id,
  quantity: raw.quantity,
  last_updated_at: raw.last_updated_at,
  product: Array.isArray(raw.product) ? raw.product[0] : raw.product
});

const transformInventoryTransaction = (raw: any): InventoryTransaction => ({
  id: raw.id,
  product_id: raw.product_id,
  transaction_type: raw.transaction_type,
  quantity: raw.quantity,
  reason: raw.reason,
  performed_by: raw.performed_by,
  created_at: raw.created_at,
  product: Array.isArray(raw.product) ? raw.product[0] : raw.product,
  performed_by_user: Array.isArray(raw.performed_by_user) ? raw.performed_by_user[0] : raw.performed_by_user
});
