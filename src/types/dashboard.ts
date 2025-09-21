import { OrderStatus } from '../../lib/types';

export interface User {
  id: string;
  email: string;
  full_name: string;
  // Add other user properties as needed
}

export interface Product {
  id: string;
  name: string;
  price: number;
  // Add other product properties as needed
}

export interface Order {
  id: string;
  user: User;
  total_amount: number;
  status: OrderStatus;
  created_at: string;
  // Add other order properties as needed
}

export interface Stock {
  id: string;
  product: Product;
  quantity: number;
  // Add other stock properties as needed
}

export interface DashboardData {
  recentOrders: Order[];
  lowStockProducts: Stock[];
  totalOrders: number;
  totalRevenue: number;
  totalProducts: number;
  // Add other dashboard metrics as needed
}
