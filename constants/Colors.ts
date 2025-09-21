export const lightTheme: Theme = {
  // Theme Colors
  tint: '#FEDC00',
  text: '#333333',
  background: '#F1EFEC',
  card: '#FFFFFF',
  border: '#E0E0E0',
  notification: '#F44336',
  
  // Border Colors
  borderLight: '#F0F0F0',
  borderDark: '#CCCCCC',
  
  // Primary Colors - Kitchen One Brand
  primary: '#FEDC00', // Figma yellow - main brand color
  primaryLight: '#FFE44D',
  primaryDark: '#E6C600',
  
  // Secondary Colors
  secondary: '#4CAF50', // Green - success, delivery
  secondaryLight: '#81C784',
  secondaryDark: '#388E3C',
  
  // Accent Colors
  accent: '#2196F3', // Blue - info, links
  accentLight: '#64B5F6',
  accentDark: '#1976D2',
  
  // Background Colors - Kitchen One Brand
  backgroundLight: '#FFFFFF',
  backgroundDark: '#E8E6E3',
  
  // Surface Colors
  surface: '#FFFFFF',
  surfaceVariant: '#F8F9FA',
  surfaceInverse: '#1A1A1A',
  
  // Text Colors
  textSecondary: '#666666',
  textTertiary: '#999999',
  textInverse: '#FFFFFF',
  
  // Status Colors
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  info: '#2196F3',
  
  // Payment Colors
  cod: '#FF9800', // Cash on Delivery
  gcash: '#00D4AA', // GCash green
  
  // Order Status Colors
  pending: '#FF9800',
  preparing: '#2196F3',
  ready: '#4CAF50',
  outForDelivery: '#9C27B0',
  delivered: '#4CAF50',
  cancelled: '#F44336',
  
  // Payment Status Colors
  paymentPending: '#FF9800',
  paymentVerified: '#4CAF50',
  paymentFailed: '#F44336',
  
  // Utility Colors
  white: '#FFFFFF',
  black: '#000000',
  
  // Status Bar
  statusBar: 'dark',
  transparent: 'transparent',
  overlay: 'rgba(0, 0, 0, 0.5)',
  
  // Shadow Colors
  shadow: 'rgba(0, 0, 0, 0.1)',
  shadowDark: 'rgba(0, 0, 0, 0.2)',
};

export const darkTheme: Theme = {
  // Theme Colors
  tint: '#FEDC00',
  text: '#FFFFFF',
  background: '#1A1A1A',
  card: '#2D2D2D',
  border: '#444444',
  notification: '#FF6B6B',
  
  // Border Colors
  borderLight: '#555555',
  borderDark: '#333333',
  
  // Primary Colors - Kitchen One Brand
  primary: '#FEDC00',
  primaryLight: '#FFE44D',
  primaryDark: '#E6C600',
  
  // Secondary Colors
  secondary: '#4CAF50',
  secondaryLight: '#81C784',
  secondaryDark: '#388E3C',
  
  // Accent Colors
  accent: '#4DABF5',
  accentLight: '#74C0FC',
  accentDark: '#1C7ED6',
  
  // Background Colors
  backgroundLight: '#2D2D2D',
  backgroundDark: '#1A1A1A',
  
  // Surface Colors
  surface: '#2D2D2D',
  surfaceVariant: '#3D3D3D',
  surfaceInverse: '#FFFFFF',
  
  // Text Colors
  textSecondary: '#A0A0A0',
  textTertiary: '#707070',
  textInverse: '#000000',
  
  // Status Colors
  success: '#4CAF50',
  warning: '#FFB74D',
  error: '#F44336',
  info: '#4DABF5',
  
  // Payment Colors
  cod: '#FFB74D',
  gcash: '#00D4AA',
  
  // Order Status Colors
  pending: '#FFB74D',
  preparing: '#4DABF5',
  ready: '#4CAF50',
  outForDelivery: '#BA68C8',
  delivered: '#4CAF50',
  cancelled: '#F44336',
  
  // Payment Status Colors
  paymentPending: '#FFB74D',
  paymentVerified: '#4CAF50',
  paymentFailed: '#F44336',
  
  // Utility Colors
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  overlay: 'rgba(0, 0, 0, 0.7)',
  
  // Shadow Colors
  shadow: 'rgba(0, 0, 0, 0.3)',
  shadowDark: 'rgba(0, 0, 0, 0.5)',
  
  // Status Bar
  statusBar: 'light',
};

// Define the Theme type with all required properties
export type Theme = {
  // Theme Colors
  tint: string;
  text: string;
  background: string;
  card: string;
  border: string;
  notification: string;
  
  // Primary Colors
  primary: string;
  primaryLight: string;
  primaryDark: string;
  
  // Secondary Colors
  secondary: string;
  secondaryLight: string;
  secondaryDark: string;
  
  // Accent Colors
  accent: string;
  accentLight: string;
  accentDark: string;
  
  // Background Colors
  backgroundLight: string;
  backgroundDark: string;
  
  // Surface Colors
  surface: string;
  surfaceVariant: string;
  surfaceInverse: string;
  
  // Text Colors
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  
  // Status Colors
  success: string;
  warning: string;
  error: string;
  info: string;
  
  // Payment Colors
  cod: string;
  gcash: string;
  
  // Order Status Colors
  pending: string;
  preparing: string;
  ready: string;
  outForDelivery: string;
  delivered: string;
  cancelled: string;
  
  // Payment Status Colors
  paymentPending: string;
  paymentVerified: string;
  paymentFailed: string;
  
  // Utility Colors
  white: string;
  black: string;
  transparent: string;
  overlay: string;
  
  // Shadow Colors
  shadow: string;
  shadowDark: string;
  
  // Status Bar
  statusBar: 'light' | 'dark';
  
  // Border Colors (for dark theme)
  borderLight?: string;
  borderDark?: string;
};

export const themes = {
  light: lightTheme,
  dark: darkTheme,
};

export default lightTheme;
