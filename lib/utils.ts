import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { Strings } from '../constants';
import { supabase } from './supabase';

// Currency formatting
export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
  }).format(amount);
};

// Date formatting
export const formatDate = (date: string | Date, formatString: string = 'MMM dd, yyyy'): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, formatString);
};

export const formatDateTime = (date: string | Date): string => {
  return formatDate(date, 'MMM dd, yyyy HH:mm');
};

export const formatRelativeTime = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(dateObj, { addSuffix: true });
};

// Phone number formatting
export const formatPhoneNumber = (phone: string): string => {
  // Remove all non-digits
  const cleaned = phone.replace(/\D/g, '');
  
  // Format as Philippine phone number
  if (cleaned.length === 11 && cleaned.startsWith('09')) {
    return `+63 ${cleaned.slice(1, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;
  }
  
  return phone;
};

// Email validation
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Phone number validation (Philippine format)
export const isValidPhoneNumber = (phone: string): boolean => {
  const phoneRegex = /^(\+63|0)9\d{9}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

// Password validation
export const isValidPassword = (password: string): boolean => {
  return password.length >= 6;
};

// Username validation
export const isValidUsername = (username: string): boolean => {
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  return usernameRegex.test(username);
};

// Get order status color
export const getOrderStatusColor = (status: string): string => {
  switch (status) {
    case 'Pending':
      return '#FF9800';
    case 'Preparing':
      return '#2196F3';
    case 'Ready for Pickup':
      return '#4CAF50';
    case 'Out for Delivery':
      return '#9C27B0';
    case 'Delivered':
      return '#4CAF50';
    case 'Cancelled':
      return '#F44336';
    default:
      return '#666666';
  }
};

// Get payment status color
export const getPaymentStatusColor = (status: string): string => {
  switch (status) {
    case 'Pending':
      return '#FF9800';
    case 'Verified':
      return '#4CAF50';
    case 'Failed':
      return '#F44336';
    default:
      return '#666666';
  }
};

// Get user role display name
export const getUserRoleDisplayName = (role: string): string => {
  switch (role) {
    case 'customer':
      return 'Customer';
    case 'admin':
      return 'Admin';
    case 'delivery_staff':
      return 'Delivery Staff';
    default:
      return role;
  }
};

// Calculate cart totals
export const calculateCartTotals = (items: any[]): { subtotal: number; delivery_fee: number; total: number } => {
  const subtotal = items.reduce((sum, item) => sum + item.total_price, 0);
  const delivery_fee = subtotal > 0 ? 50 : 0; // Fixed delivery fee
  const total = subtotal + delivery_fee;
  
  return { subtotal, delivery_fee, total };
};

// Generate initials from name
export const getInitials = (name: string): string => {
  if (!name) return '';
  
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

// Truncate text
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
};

// Generate random ID
export const generateId = (): string => {
  return Math.random().toString(36).substr(2, 9);
};

// Debounce function
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: ReturnType<typeof setTimeout>;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

// Throttle function
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};

// Deep clone object
export const deepClone = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as any;
  if (obj instanceof Array) return obj.map(item => deepClone(item)) as any;
  if (typeof obj === 'object') {
    const clonedObj = {} as any;
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
  return obj;
};

// Check if object is empty
export const isEmpty = (obj: any): boolean => {
  if (obj == null) return true;
  if (Array.isArray(obj) || typeof obj === 'string') return obj.length === 0;
  if (obj instanceof Map || obj instanceof Set) return obj.size === 0;
  if (typeof obj === 'object') return Object.keys(obj).length === 0;
  return false;
};

// Capitalize first letter
export const capitalize = (str: string): string => {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

// Convert to title case
export const toTitleCase = (str: string): string => {
  if (!str) return str;
  return str
    .toLowerCase()
    .split(' ')
    .map(word => capitalize(word))
    .join(' ');
};

// Format file size
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Validate image file
export const isValidImageFile = (file: any): boolean => {
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const maxSize = 5 * 1024 * 1024; // 5MB
  
  return validTypes.includes(file.type) && file.size <= maxSize;
};

// Get file extension
export const getFileExtension = (filename: string): string => {
  return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2);
};

// Sleep function for async operations
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// Retry function for API calls
export const retry = async <T>(
  fn: () => Promise<T>,
  retries: number = 3,
  delay: number = 1000
): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    if (retries > 0) {
      await sleep(delay);
      return retry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
};

// Generate random number between min and max
export const randomNumber = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

// Generate random string
export const randomString = (length: number = 8): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}; 

/**
 * Utility function to assign admin role to a user
 * This should only be used for testing or manual role assignment
 */
export const assignAdminRole = async (userId: string) => {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', userId);

    if (error) {
      console.error('Error assigning admin role:', error);
      return { success: false, error: error.message };
    }

    console.log('Admin role assigned successfully to user:', userId);
    return { success: true };
  } catch (error) {
    console.error('Error in assignAdminRole:', error);
    return { success: false, error: 'Failed to assign admin role' };
  }
};

/**
 * Utility function to check if a user has admin role
 */
export const isUserAdmin = async (userId: string) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('Error checking admin role:', error);
      return false;
    }

    return data?.role === 'admin';
  } catch (error) {
    console.error('Error in isUserAdmin:', error);
    return false;
  }
}; 

export const formatCustomizationDetails = (customization: any): string => {
  if (!customization) return 'No customizations';
  
  try {
    // If it's already a string, try to parse it
    const details = typeof customization === 'string' ? JSON.parse(customization) : customization;
    
    const formattedParts: string[] = [];
    
    // Format size
    if (details.size) {
      formattedParts.push(`Size: ${details.size}`);
    }
    
    // Format crust
    if (details.crust) {
      formattedParts.push(`Crust: ${details.crust}`);
    }
    
    // Format toppings if available
    if (details.toppings && Array.isArray(details.toppings)) {
      const toppings = details.toppings.map((t: any) => t.name || t).join(', ');
      if (toppings) {
        formattedParts.push(`Toppings: ${toppings}`);
      }
    }
    
    // Format other customizations
    if (details.extra_cheese) {
      formattedParts.push('Extra Cheese: Yes');
    }
    
    if (details.special_instructions) {
      formattedParts.push(`Special Instructions: ${details.special_instructions}`);
    }
    
    return formattedParts.length > 0 ? formattedParts.join(' • ') : 'Standard';
  } catch (error) {
    console.error('Error formatting customization details:', error);
    return 'Custom order';
  }
}; 