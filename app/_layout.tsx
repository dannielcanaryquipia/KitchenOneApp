import { useEffect, useState } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Font from 'expo-font';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ThemeWrapper from '../components/ThemeWrapper';
import { Fonts } from '../constants';
import { SplashScreen } from 'expo-router';
import { useTheme } from '../components/ThemeWrapper';

// Prevent the splash screen from auto-hiding before auth is determined
SplashScreen.preventAutoHideAsync();

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 2,
    },
  },
});

function InitialLayout() {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const { user, role, loading } = useAuth();

  // Load custom fonts
  useEffect(() => {
    async function loadFonts() {
      try {
        await Font.loadAsync({
          [Fonts.primary.regular]: require('../assets/fonts/Poppins-Regular.ttf'),
          [Fonts.primary.medium]: require('../assets/fonts/Poppins-Medium.ttf'),
          [Fonts.primary.semiBold]: require('../assets/fonts/Poppins-SemiBold.ttf'),
          [Fonts.primary.bold]: require('../assets/fonts/Poppins-Bold.ttf'),
          [Fonts.display.regular]: require('../assets/fonts/PlayfairDisplay-VariableFont_wght.ttf'),
          [Fonts.display.italic]: require('../assets/fonts/PlayfairDisplay-Italic-VariableFont_wght.ttf'),
        });
        setFontsLoaded(true);
      } catch (error) {
        console.error('Error loading fonts:', error);
        setFontsLoaded(true); // Continue without custom fonts
      }
    }
    loadFonts();
  }, []);

  // Handle authentication state changes and redirection
  useEffect(() => {
    if (!loading && fontsLoaded) {
      // Hide the splash screen once we know the auth state and fonts are loaded
      SplashScreen.hideAsync();

      console.log('Auth state changed - User:', user ? 'Logged in' : 'Not logged in', 'Role:', role);

      // Redirect based on user and role
      if (!user) {
        // No user, go to the auth group
        console.log('No user found, redirecting to sign-in');
        router.replace('/(auth)/sign-in');
      } else if (role) {
        // User exists with a role, redirect based on their role
        console.log('User found with role:', role, 'redirecting...');
        
        // Add a small delay to ensure navigation is ready
        const timer = setTimeout(() => {
          switch (role) {
            case 'customer':
              console.log('Redirecting to customer dashboard');
              router.replace('/(customer)/(tabs)');
              break;
            case 'admin':
              console.log('Redirecting to admin dashboard');
              router.replace('/(admin)');
              break;
            case 'delivery_staff':
              console.log('Redirecting to delivery dashboard');
              router.replace('/(delivery)');
              break;
            default:
              // Fallback for unassigned roles, log them out
              console.log('Unknown role:', role, 'logging out user');
              router.replace('/(auth)/sign-in');
              break;
          }
        }, 100); // Small delay to ensure navigation is ready
        
        return () => clearTimeout(timer);
      } else {
        // User exists but no role, this shouldn't happen but handle gracefully
        console.log('User found but no role, fetching profile again...');
        // Try to fetch profile again in case it wasn't loaded properly
        const fetchProfile = async () => {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('role')
              .eq('id', session.user.id)
              .single();
              
            if (profile?.role) {
              console.log('Found role after retry:', profile.role);
              // The role update will trigger this effect again
              return;
            }
          }
          console.log('Still no role found, redirecting to sign-in');
          router.replace('/(auth)/sign-in');
        };
        
        fetchProfile();
      }
    }
  }, [user, role, loading, fontsLoaded]);

  // Show loading screen while checking authentication or loading fonts
  if (loading || !fontsLoaded) {
    return <LoadingSpinner fullScreen text="Loading..." />;
  }

  // Define your app's main navigation routes
  const { theme } = useTheme();

  return (
    <ThemeWrapper>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={theme.statusBar === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: theme.background },
          }}
        >
          {!loading && (
            <>
              {!user ? (
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              ) : role === 'admin' ? (
                <Stack.Screen name="(admin)" options={{ headerShown: false }} />
              ) : role === 'delivery_staff' ? (
                <Stack.Screen name="(delivery)" options={{ headerShown: false }} />
              ) : (
                <Stack.Screen name="(customer)" options={{ headerShown: false }} />
              )}
            </>
          )}
        </Stack>
      </QueryClientProvider>
    </ThemeWrapper>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <InitialLayout />
    </QueryClientProvider>
  );
}
