import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Colors, Layout, Styles, Strings } from '../../constants';

export default function ForgotPasswordScreen() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleResetPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    try {
      setLoading(true);
      const result = await resetPassword(email.trim());
      
      if (result.success) {
        setEmailSent(true);
      } else {
        Alert.alert('Error', result.error || 'Failed to send reset email');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (emailSent) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="mail" size={80} color={Colors.success} />
          </View>
          
          <Text style={styles.title}>Check Your Email</Text>
          <Text style={styles.subtitle}>
            We've sent a password reset link to:
          </Text>
          <Text style={styles.email}>{email}</Text>
          
          <Text style={styles.instructions}>
            Click the link in the email to reset your password. The link will expire in 1 hour.
          </Text>

          <View style={styles.buttonContainer}>
            <Button
              title="Resend Email"
              onPress={handleResetPassword}
              loading={loading}
              variant="outline"
              fullWidth
              style={styles.button}
            />
            
            <Link href="/sign-in" asChild>
              <TouchableOpacity>
                <Text style={styles.backToSignIn}>Back to Sign In</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="lock-open" size={80} color={Colors.primary} />
        </View>
        
        <Text style={styles.title}>Forgot Password?</Text>
        <Text style={styles.subtitle}>
          Enter your email address and we'll send you a link to reset your password.
        </Text>

        <Input
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Button
          title="Send Reset Link"
          onPress={handleResetPassword}
          loading={loading}
          fullWidth
          style={styles.button}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Remember your password?</Text>
          <Link href="/sign-in" asChild>
            <TouchableOpacity>
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: Layout.screenPadding,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: Layout.spacing.xl,
  },
  title: {
    fontSize: Layout.fontSize.xxxl,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Layout.spacing.medium,
  },
  subtitle: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: Layout.lineHeight.medium,
    marginBottom: Layout.spacing.xl,
  },
  email: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: Layout.spacing.medium,
  },
  instructions: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: Layout.lineHeight.small,
    marginBottom: Layout.spacing.xl,
  },
  button: {
    marginBottom: Layout.spacing.large,
  },
  buttonContainer: {
    alignItems: 'center',
  },
  backToSignIn: {
    fontSize: Layout.fontSize.medium,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: Layout.spacing.medium,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Layout.spacing.large,
  },
  footerText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
  linkText: {
    fontSize: Layout.fontSize.medium,
    fontWeight: '600',
    marginLeft: Layout.spacing.xs,
  },
});