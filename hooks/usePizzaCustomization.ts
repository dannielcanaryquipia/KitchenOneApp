import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { Crust, PizzaOption, Product } from '../lib/types';

export const usePizzaCustomization = (productId?: string) => {
  const [crusts, setCrusts] = useState<Crust[]>([]);
  const [toppings, setToppings] = useState<any[]>([]);
  const [pizzaOptions, setPizzaOptions] = useState<PizzaOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCrusts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('crusts')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setCrusts(data || []);
    } catch (err) {
      console.error('Error loading crusts:', err);
    }
  }, []);

  const loadToppings = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('toppings')
        .select('id, name')
        .order('name');

      if (error) throw error;
      setToppings(data || []);
    } catch (err) {
      console.error('Error loading toppings:', err);
    }
  }, []);

  const loadPizzaOptions = useCallback(async () => {
    if (!productId) return;

    try {
      const { data, error } = await supabase
        .from('pizza_options')
        .select(`
          id,
          product_id,
          size,
          price,
          crust_id,
          crust:crusts(id, name)
        `)
        .eq('product_id', productId)
        .order('size');

      if (error) throw error;
      setPizzaOptions((data || []).map(transformPizzaOption));
    } catch (err) {
      console.error('Error loading pizza options:', err);
    }
  }, [productId]);

  const getAvailableToppings = useCallback(async (pizzaOptionId: string) => {
    try {
      const { data, error } = await supabase
        .from('pizza_topping_options')
        .select(`
          id,
          pizza_option_id,
          topping_id,
          topping:toppings(id, name)
        `)
        .eq('pizza_option_id', pizzaOptionId);

      if (error) throw error;
      return (data || []).map(item => item.topping);
    } catch (err) {
      console.error('Error loading available toppings:', err);
      return [];
    }
  }, []);

  const createPizzaOption = useCallback(async (
    productId: string,
    size: string,
    price: number,
    crustId: string
  ) => {
    try {
      const { data, error } = await supabase
        .from('pizza_options')
        .insert({
          product_id: productId,
          size,
          price,
          crust_id: crustId
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (err) {
      console.error('Error creating pizza option:', err);
      return null;
    }
  }, []);

  const addToppingToOption = useCallback(async (pizzaOptionId: string, toppingId: string) => {
    try {
      const { error } = await supabase
        .from('pizza_topping_options')
        .insert({
          pizza_option_id: pizzaOptionId,
          topping_id: toppingId
        });

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Error adding topping to option:', err);
      return false;
    }
  }, []);

  const removeToppingFromOption = useCallback(async (pizzaOptionId: string, toppingId: string) => {
    try {
      const { error } = await supabase
        .from('pizza_topping_options')
        .delete()
        .eq('pizza_option_id', pizzaOptionId)
        .eq('topping_id', toppingId);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Error removing topping from option:', err);
      return false;
    }
  }, []);

  const calculatePizzaPrice = useCallback((
    basePrice: number,
    size: string,
    selectedToppings: string[]
  ) => {
    // Base pricing logic - can be customized
    const sizeMultipliers: { [key: string]: number } = {
      'Small': 1.0,
      'Medium': 1.2,
      'Large': 1.4,
      'Extra Large': 1.6
    };

    const toppingPrice = 50; // Fixed price per topping
    const sizeMultiplier = sizeMultipliers[size] || 1.0;
    
    return (basePrice * sizeMultiplier) + (selectedToppings.length * toppingPrice);
  }, []);

  const refresh = useCallback(() => {
    loadCrusts();
    loadToppings();
    if (productId) {
      loadPizzaOptions();
    }
  }, [productId, loadCrusts, loadToppings, loadPizzaOptions]);

  useEffect(() => {
    loadCrusts();
    loadToppings();
  }, [loadCrusts, loadToppings]);

  useEffect(() => {
    if (productId) {
      loadPizzaOptions();
    }
  }, [productId, loadPizzaOptions]);

  return {
    crusts,
    toppings,
    pizzaOptions,
    loading,
    error,
    getAvailableToppings,
    createPizzaOption,
    addToppingToOption,
    removeToppingFromOption,
    calculatePizzaPrice,
    refresh
  };
};

// Transform function
const transformPizzaOption = (raw: any): PizzaOption => ({
  id: raw.id,
  product_id: raw.product_id,
  size: raw.size,
  price: raw.price,
  crust_id: raw.crust_id,
  crust: Array.isArray(raw.crust) ? raw.crust[0] : raw.crust
});
