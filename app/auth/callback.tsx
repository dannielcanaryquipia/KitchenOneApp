import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { Colors, Layout, Strings } from '../../constants';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState<string>('Verifying your email...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        console.log('Auth callback triggered with params:', params);
        setStatus('Checking authentication...');
        
        // Add a small delay to ensure auth state is updated
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Handle the auth callback
        const { data, error } = await supabase.auth.getSession();
        
        console.log('Session data:', data);
        
        if (error) {
          console.error('Auth callback error:', error);
          setError('Authentication failed. Please try signing in again.');
          setTimeout(() => router.replace('/sign-in'), 2000);
          return;
        }

        if (data.session && data.session.user) {
          console.log('User authenticated, checking profile...');
          setStatus('Loading your profile...');
          
          // Check if user has a profile and get their role
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.session.user.id)
            .single();

          if (profileError) {
            console.error('Error fetching profile:', profileError);
            
            // If profile doesn't exist, try to create one
            if (profileError.code === 'PGRST116') {
              setStatus('Creating your profile...');
              
              // Create a default profile
              const { error: createError } = await supabase
                .from('profiles')
                .insert([
                  {
                    id: data.session.user.id,
                    username: data.session.user.email?.split('@')[0] || 'user',
                    full_name: data.session.user.user_metadata?.full_name || 'User',
                    phone_number: data.session.user.user_metadata?.phone_number || null,
                    role: 'customer', // Default role
                  },
                ]);

              if (createError) {
                console.error('Error creating profile:', createError);
                setError('Failed to create profile. Please contact support.');
                setTimeout(() => router.replace('/sign-in'), 2000);
                return;
              }

              // Try to fetch the profile again
              const { data: newProfile, error: fetchError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', data.session.user.id)
                .single();

              if (fetchError) {
                console.error('Error fetching new profile:', fetchError);
                setError('Profile creation failed. Please contact support.');
                setTimeout(() => router.replace('/sign-in'), 2000);
                return;
              }

              console.log('Profile created successfully:', newProfile);
              setStatus('Redirecting to dashboard...');
              router.replace('/(customer)/(tabs)');
              return;
            } else {
              setError('Profile not found. Please contact support.');
              setTimeout(() => router.replace('/sign-in'), 2000);
              return;
            }
          }

          console.log('User profile:', profile);
          console.log('User role:', profile.role);

          // Redirect based on role
          setStatus('Redirecting to dashboard...');
          
          if (profile.role === 'admin') {
            console.log('Redirecting to admin dashboard');
            router.replace('/(admin)');
          } else if (profile.role === 'customer') {
            console.log('Redirecting to customer dashboard');
            router.replace('/(customer)/(tabs)');
          } else if (profile.role === 'delivery_staff') {
            console.log('Redirecting to delivery dashboard');
            router.replace('/(delivery)');
          } else {
            console.log('Unknown role, redirecting to customer dashboard');
            router.replace('/(customer)/(tabs)');
          }
        } else {
          console.log('No session found, redirecting to sign in');
          setError('No active session found. Please sign in again.');
          setTimeout(() => router.replace('/sign-in'), 2000);
        }
      } catch (error) {
        console.error('Error handling auth callback:', error);
        setError('An unexpected error occurred. Please try again.');
        setTimeout(() => router.replace('/sign-in'), 2000);
      }
    };

    handleAuthCallback();
  }, [router, params]);

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
        <Text style={styles.redirectText}>Redirecting to sign in...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LoadingSpinner size="large" />
      <Text style={styles.text}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Layout.screenPadding,
  },
  text: {
    fontSize: Layout.fontSize.large,
    color: Colors.text,
    marginTop: Layout.spacing.large,
    textAlign: 'center',
  },
  errorText: {
    fontSize: Layout.fontSize.large,
    color: Colors.error,
    marginTop: Layout.spacing.large,
    textAlign: 'center',
  },
  redirectText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    marginTop: Layout.spacing.medium,
    textAlign: 'center',
  },
}); 