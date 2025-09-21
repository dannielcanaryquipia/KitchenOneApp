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
import { Colors, Layout, Styles, Strings } from '../../constants';
import { isValidEmail, isValidPassword, isValidUsername, isValidPhoneNumber } from '../../lib/utils';

export default function SignUpScreen() {
  const { signUp, loading } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    username: '',
    phoneNumber: '',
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
    } else if (!isValidPassword(formData.password)) {
      newErrors.password = Strings.invalidPassword;
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = Strings.required;
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = Strings.passwordMismatch;
    }

    if (!formData.fullName) {
      newErrors.fullName = Strings.required;
    }

    if (!formData.username) {
      newErrors.username = Strings.required;
    } else if (!isValidUsername(formData.username)) {
      newErrors.username = 'Username must be 3-20 characters and contain only letters, numbers, and underscores';
    }

    if (formData.phoneNumber && !isValidPhoneNumber(formData.phoneNumber)) {
      newErrors.phoneNumber = Strings.invalidPhone;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignUp = async () => {
    if (!validateForm()) return;

    const result = await signUp(formData.email, formData.password, {
      full_name: formData.fullName,
      username: formData.username,
      phone_number: formData.phoneNumber || undefined,
    });
    
    if (result && result.success) {
      Alert.alert(
        'Account Created',
        'Your account has been created successfully! Please check your email to verify your account. After verification, you can sign in to your account.',
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert('Sign Up Failed', result?.error || Strings.somethingWentWrong);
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
          <Text style={styles.formTitle}>{Strings.signUp}</Text>
          
          <Input
            label={Strings.fullName}
            value={formData.fullName}
            onChangeText={(text) => updateFormData('fullName', text)}
            placeholder="Enter your full name"
            leftIcon="person"
            error={errors.fullName}
            required
          />

          <Input
            label={Strings.username}
            value={formData.username}
            onChangeText={(text) => updateFormData('username', text)}
            placeholder="Choose a username"
            autoCapitalize="none"
            autoCorrect={false}
            leftIcon="at"
            error={errors.username}
            required
          />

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
            label={Strings.phoneNumber}
            value={formData.phoneNumber}
            onChangeText={(text) => updateFormData('phoneNumber', text)}
            placeholder="Enter your phone number (optional)"
            keyboardType="phone-pad"
            leftIcon="call"
            error={errors.phoneNumber}
          />

          <Input
            label={Strings.password}
            value={formData.password}
            onChangeText={(text) => updateFormData('password', text)}
            placeholder="Create a password"
            secureTextEntry
            leftIcon="lock-closed"
            error={errors.password}
            required
          />

          <Input
            label={Strings.confirmPassword}
            value={formData.confirmPassword}
            onChangeText={(text) => updateFormData('confirmPassword', text)}
            placeholder="Confirm your password"
            secureTextEntry
            leftIcon="lock-closed"
            error={errors.confirmPassword}
            required
          />

          <Button
            title={Strings.signUp}
            onPress={handleSignUp}
            loading={loading}
            fullWidth
            style={styles.signUpButton}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/sign-in" asChild>
            <Button
              title={Strings.signIn}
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
    marginTop: Layout.spacing.xl,
    marginBottom: Layout.spacing.large,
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
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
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
  signUpButton: {
    marginTop: Layout.spacing.large,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Layout.spacing.large,
  },
  footerText: {
    fontSize: Layout.fontSize.medium,
    color: Colors.textSecondary,
  },
}); 