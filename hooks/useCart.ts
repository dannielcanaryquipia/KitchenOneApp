import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Product, PizzaOption, Crust } from '../lib/types';
import { formatCurrency } from '../lib/utils';

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  unit_price: number;
  customization?: {
    size?: string;
    crust?: string;
    toppings?: string[];
    pizza_option_id?: string;
  };
}

interface CartState {
  items: CartItem[];
  addItem: (product: Product, quantity?: number, customization?: CartItem['customization']) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
  getItemById: (itemId: string) => CartItem | undefined;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product: Product, quantity = 1, customization) => {
        set((state) => {
          const existingItem = state.items.find(item => 
            item.product.id === product.id && 
            JSON.stringify(item.customization) === JSON.stringify(customization)
          );

          if (existingItem) {
            // Update existing item quantity
            return {
              items: state.items.map(item =>
                item.id === existingItem.id
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              ),
            };
          } else {
            // Add new item
            const newItem: CartItem = {
              id: `${product.id}-${Date.now()}`,
              product,
              quantity,
              unit_price: product.base_price,
              customization,
            };
            return {
              items: [...state.items, newItem],
            };
          }
        });
      },

      removeItem: (itemId: string) => {
        set((state) => ({
          items: state.items.filter(item => item.id !== itemId),
        }));
      },

      updateQuantity: (itemId: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(itemId);
          return;
        }

        set((state) => ({
          items: state.items.map(item =>
            item.id === itemId ? { ...item, quantity } : item
          ),
        }));
      },

      clearCart: () => {
        set({ items: [] });
      },

      getTotal: () => {
        const { items } = get();
        return items.reduce((total, item) => {
          return total + (item.unit_price * item.quantity);
        }, 0);
      },

      getItemCount: () => {
        const { items } = get();
        return items.reduce((count, item) => count + item.quantity, 0);
      },

      getItemById: (itemId: string) => {
        const { items } = get();
        return items.find(item => item.id === itemId);
      },
    }),
    {
      name: 'cart-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
); 