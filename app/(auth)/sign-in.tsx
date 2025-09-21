import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Logo from '../../components/common/Logo';
import Title from '../../components/common/Title';
import StyledText from '../../components/common/StyledText';
import { Colors, Layout, Styles, Strings, Fonts } from '../../constants';
import { isValidEmail } from '../../lib/utils';

export default function SignInScreen() {
  const { signIn, resendVerificationEmail, loading } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.email) {
      newErrors.email = Strings.required;
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = Strings.invalidEmail;
    }

    if (!formData.password) {
      newErrors.password = Strings.required;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignIn = async () => {
    if (!validateForm()) return;

    const result = await signIn(formData.email, formData.password);
    
    if (result && !result.success) {
      if (result.error?.includes('verify your email')) {
        Alert.alert(
          'Email Not Verified',
          result.error,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Resend Verification', 
              onPress: () => handleResendVerification() 
            }
          ]
        );
      } else {
      Alert.alert('Sign In Failed', result.error || Strings.somethingWentWrong);
      }
    }
  };

  const handleResendVerification = async () => {
    const result = await resendVerificationEmail(formData.email);
    
    if (result && result.success) {
      Alert.alert(
        'Verification Email Sent',
        'Please check your email and click the verification link to activate your account.',
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert('Error', result?.error || 'Failed to send verification email');
    }
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Logo size="large" />
          </View>
          <Title variant="h1" style={styles.title}>KITCHEN ONE</Title>
          <StyledText variant="body2" color={Colors.textSecondary} style={styles.subtitle}>
            {Strings.appTagline}
          </StyledText>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>{Strings.signIn}</Text>
          
          <Input
            label={Strings.email}
            value={formData.email}
            onChangeText={(text) => updateFormData('email', text)}
            placeholder="Enter your email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            leftIcon="mail"
            error={errors.email}
            required
          />

          <Input
            label={Strings.password}
            value={formData.password}
            onChangeText={(text) => updateFormData('password', text)}
            placeholder="Enter your password"
            secureTextEntry
            leftIcon="lock-closed"
            error={errors.password}
            required
          />

          <View style={styles.signInContainer}>
            <Link href="/forgot-password" style={styles.forgotPasswordLink}>
              <Text style={styles.forgotPasswordText}>{Strings.forgotPassword}</Text>
            </Link>
            <Button
              title={Strings.signIn}
              onPress={handleSignIn}
              loading={loading}
              fullWidth
              style={styles.signInButton}
            />
          </View>
        </View>

        <View style={styles.footer}>
          <StyledText variant="body2" style={styles.footerText}>Don't have an account? </StyledText>
          <Link href="/sign-up" asChild>
            <Button
              title={Strings.signUp}
              onPress={() => {}}
              variant="ghost"
              size="small"
            />
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: Layout.screenPadding,
  },
  header: {
    alignItems: 'center',
    marginTop: Layout.spacing.xxl,
    marginBottom: Layout.spacing.xl,
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.large,
  },
  title: {
    color: Colors.text,
    marginBottom: Layout.spacing.small,
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
  },
  formContainer: {
    flex: 1,
    marginBottom: Layout.spacing.large,
  },
  formTitle: {
    fontSize: Layout.fontSize.xxl,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: Layout.spacing.large,
    textAlign: 'center',
  },
  signInContainer: {
    width: '100%',
    marginTop: Layout.spacing.large,
  },
  signInButton: {
    marginTop: 0,
  },
  forgotPasswordLink: {
    alignSelf: 'flex-end',
    marginBottom: Layout.spacing.medium,
  },
  forgotPasswordText: {
    color: Colors.text,
    fontSize: Layout.fontSize.small,
    fontFamily: Fonts.primary.medium,
    textDecorationLine: 'none',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.large,
  },
  footerText: {
    color: Colors.textSecondary,
  },
}); 