import React, { useEffect, createContext, useContext } from 'react';
import { StatusBar } from 'react-native';
import { ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { ThemeProvider as ThemeContextProvider, useTheme as useThemeContext } from '../contexts/ThemeContext';
import { Theme, lightTheme } from '../constants/Colors';

type ThemeWrapperProps = {
  children: React.ReactNode;
};

// Create a theme context for components
type ThemeContextType = {
  theme: Theme;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextType>({
  theme: lightTheme,
  isDark: false,
});

// Custom hook to use the theme
export const useTheme = (): ThemeContextType => {
  return useContext(ThemeContext);
};

// Wrapper component that provides theme to navigation and components
const ThemedApp = ({ children }: ThemeWrapperProps) => {
  const { theme, isDark } = useThemeContext();

  // Update status bar style based on theme
  useEffect(() => {
    StatusBar.setBarStyle(isDark ? 'light-content' : 'dark-content');
  }, [isDark]);

  // Create navigation theme based on our app theme
  const navigationTheme = {
    dark: isDark,
    colors: {
      primary: theme.primary,
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
      notification: theme.notification,
    },
    // Add required font styles
    fonts: {
      regular: {
        fontFamily: 'System',
        fontWeight: '400',
      },
      medium: {
        fontFamily: 'System',
        fontWeight: '500',
      },
      bold: {
        fontFamily: 'System',
        fontWeight: '700',
      },
      heavy: {
        fontFamily: 'System',
        fontWeight: '900',
      },
    },
  } as const;

  return (
    <ThemeContext.Provider value={{ theme, isDark }}>
      <NavigationThemeProvider value={navigationTheme}>
        {children}
      </NavigationThemeProvider>
    </ThemeContext.Provider>
  );
};

// Main ThemeWrapper that wraps the entire app
const ThemeWrapper = ({ children }: ThemeWrapperProps) => {
  return (
    <ThemeContextProvider>
      <ThemedApp>{children}</ThemedApp>
    </ThemeContextProvider>
  );
};

export default ThemeWrapper;
