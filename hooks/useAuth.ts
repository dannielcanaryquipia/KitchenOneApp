import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User, Profile } from '../lib/types';
import { Strings } from '../constants';

interface AuthState {
  user: User | null;
  profile: Profile | null;
  role: 'customer' | 'admin' | 'delivery_staff' | null;
  loading: boolean;
  error: string | null;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    profile: null,
    role: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    // Get initial session
    getSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session?.user?.id);
        
        if (event === 'SIGNED_IN' && session?.user) {
          console.log('User signed in, fetching profile...');
          await getProfile(session.user.id);
        } else if (event === 'SIGNED_OUT') {
          console.log('User signed out, clearing state...');
          setAuthState({
            user: null,
            profile: null,
            role: null,
            loading: false,
            error: null,
          });
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          console.log('Token refreshed, updating user...');
          await getProfile(session.user.id);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const getSession = async () => {
    try {
      console.log('Getting initial session...');
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('Error getting session:', error);
        setAuthState(prev => ({
          ...prev,
          loading: false,
          error: error.message,
        }));
        return;
      }

      if (session?.user) {
        console.log('Initial session found for user:', session.user.id);
        await getProfile(session.user.id);
      } else {
        console.log('No initial session found');
        setAuthState({
          user: null,
          profile: null,
          role: null,
          loading: false,
          error: null,
        });
      }
    } catch (error) {
      console.error('Error in getSession:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: Strings.somethingWentWrong,
      }));
    }
  };

  const getProfile = async (userId: string) => {
    try {
      console.log('Fetching profile for user:', userId);
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        // If profile fetch fails, still set the user but with null profile
        const { data: { session } } = await supabase.auth.getSession();
        setAuthState(prev => ({
          ...prev,
          user: session?.user || null,
          profile: null,
          role: null,
          loading: false,
          error: error.message,
        }));
        return;
      }

      // Get the current user from session
      const { data: { session } } = await supabase.auth.getSession();
      
      console.log('Profile fetched successfully:', profile?.role);
      
      setAuthState(prev => ({
        ...prev,
        user: session?.user || null,
        profile: profile || null,
        role: profile?.role || null,
        loading: false,
        error: null,
      }));
    } catch (error) {
      console.error('Error in getProfile:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: Strings.somethingWentWrong,
      }));
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      console.log('Attempting sign in for:', email);

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      console.log('Sign in response:', { data, error });

      if (error) {
        console.error('Sign in error:', error);
        setAuthState(prev => ({
          ...prev,
          loading: false,
          error: error.message,
        }));
        return { success: false, error: error.message };
      }

      if (data.user) {
        console.log('User signed in successfully:', data.user.id);
        console.log('Email confirmed:', data.user.email_confirmed_at);
        
        // Check if email is confirmed
        if (!data.user.email_confirmed_at) {
          const errorMsg = 'Please verify your email before signing in. Check your email for a verification link.';
          setAuthState(prev => ({
            ...prev,
            loading: false,
            error: errorMsg,
          }));
          return { success: false, error: errorMsg };
        }

        // Explicitly fetch profile after successful sign-in
        console.log('Fetching profile after sign-in...');
        await getProfile(data.user.id);
        
        // Get the updated auth state after profile fetch
        const { data: { session } } = await supabase.auth.getSession();
        console.log('Updated session after profile fetch:', session);
        
        return { success: true };
      }

      return { success: false, error: 'No user data received' };
    } catch (error) {
      console.error('Sign in catch error:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: Strings.somethingWentWrong,
      }));
      return { success: false, error: Strings.somethingWentWrong };
    }
  };

  const signUp = async (email: string, password: string, profile: Partial<Profile>) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: profile.username,
            full_name: profile.full_name,
            phone_number: profile.phone_number,
          },
          emailRedirectTo: 'kitchenoneapp://auth/callback',
        },
      });

      if (error) {
        setAuthState(prev => ({
          ...prev,
          loading: false,
          error: error.message,
        }));
        return { success: false, error: error.message };
      }

      if (data.user) {
        // Check if profile already exists before creating
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', data.user.id)
          .single();

        if (!existingProfile) {
          // Only create profile if it doesn't exist
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            {
              id: data.user.id,
              username: profile.username,
              full_name: profile.full_name,
              phone_number: profile.phone_number,
              role: 'customer',
            },
          ]);

        if (profileError) {
          console.error('Error creating profile:', profileError);
            // Don't fail the signup if profile creation fails
            // The profile might be created by a database trigger or later
          }
        }

        // Profile will be fetched by the onAuthStateChange listener if auto-confirm is enabled
        return { success: true };
      }
    } catch (error) {
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: Strings.somethingWentWrong,
      }));
      return { success: false, error: Strings.somethingWentWrong };
    }
  };

  const signOut = async () => {
    try {
      console.log('Signing out...');
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      // If user is delivery staff, update their availability status
      if (authState.profile?.role === 'delivery_staff') {
        try {
          console.log('Updating delivery staff availability status...');
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ 
              last_login: new Date().toISOString(),
              // Add any delivery-specific fields that need to be updated
            })
            .eq('id', authState.profile.id);

          if (updateError) {
            console.error('Error updating delivery staff status:', updateError);
          } else {
            console.log('Delivery staff status updated successfully');
          }
        } catch (error) {
          console.error('Error updating delivery staff status:', error);
        }
      }

      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error('Sign out error:', error);
        setAuthState(prev => ({
          ...prev,
          loading: false,
          error: error.message,
        }));
        return { success: false, error: error.message };
      }

      console.log('Successfully signed out from Supabase');

      // State will be cleared by the onAuthStateChange listener
      return { success: true };
    } catch (error) {
      console.error('Sign out catch error:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: Strings.somethingWentWrong,
      }));
      return { success: false, error: Strings.somethingWentWrong };
    }
  };

  const signOutDeliveryStaff = async () => {
    try {
      console.log('Delivery staff signing out...');
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      // Update delivery staff availability status
      if (authState.profile?.role === 'delivery_staff') {
        try {
          console.log('Marking delivery staff as unavailable...');
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ 
              last_login: new Date().toISOString(),
              // You can add more fields here like is_available: false if needed
            })
            .eq('id', authState.profile.id);

          if (updateError) {
            console.error('Error updating delivery staff status:', updateError);
          } else {
            console.log('Delivery staff marked as unavailable');
          }
        } catch (error) {
          console.error('Error updating delivery staff status:', error);
        }
      }

      // Sign out from authentication
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error('Delivery staff sign out error:', error);
        setAuthState(prev => ({
          ...prev,
          loading: false,
          error: error.message,
        }));
        return { success: false, error: error.message };
      }

      console.log('Delivery staff successfully signed out from Supabase');

      // State will be cleared by the onAuthStateChange listener
      return { success: true };
    } catch (error) {
      console.error('Delivery staff sign out catch error:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: Strings.somethingWentWrong,
      }));
      return { success: false, error: Strings.somethingWentWrong };
    }
  };

  const resetPassword = async (email: string) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'kitchenoneapp://auth/callback',
      });

      if (error) {
        setAuthState(prev => ({
          ...prev,
          loading: false,
          error: error.message,
        }));
        return { success: false, error: error.message };
      }

      setAuthState(prev => ({ ...prev, loading: false }));
      return { success: true };
    } catch (error) {
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: Strings.somethingWentWrong,
      }));
      return { success: false, error: Strings.somethingWentWrong };
    }
  };

  const resendVerificationEmail = async (email: string) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
        options: {
          emailRedirectTo: 'kitchenoneapp://auth/callback',
        },
      });

      if (error) {
        setAuthState(prev => ({
          ...prev,
          loading: false,
          error: error.message,
        }));
        return { success: false, error: error.message };
      }

      setAuthState(prev => ({ ...prev, loading: false }));
      return { success: true };
    } catch (error) {
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: Strings.somethingWentWrong,
      }));
      return { success: false, error: Strings.somethingWentWrong };
    }
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    try {
      if (!authState.user) {
        return { success: false, error: 'No user logged in' };
      }

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', authState.user.id);

      if (error) {
        return { success: false, error: error.message };
      }

      // Refresh profile
      await getProfile(authState.user.id);
      return { success: true };
    } catch (error) {
      return { success: false, error: Strings.somethingWentWrong };
    }
  };

  // Computed properties for backward compatibility
  const isAuthenticated = !!authState.user;
  const isAdmin = authState.role === 'admin';
  const isCustomer = authState.role === 'customer';
  const isDeliveryStaff = authState.role === 'delivery_staff';

  // Debug logging
  console.log('Auth State:', {
    user: authState.user?.id,
    profile: authState.profile?.role,
    role: authState.role,
    isAuthenticated,
    isAdmin,
    isCustomer,
    isDeliveryStaff,
    loading: authState.loading,
    error: authState.error,
  });

  return {
    ...authState,
    signIn,
    signUp,
    signOut,
    signOutDeliveryStaff,
    resetPassword,
    resendVerificationEmail,
    updateProfile,
    isAuthenticated,
    isAdmin,
    isCustomer,
    isDeliveryStaff,
  };
}; 