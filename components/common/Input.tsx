import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TextInputProps,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Layout, Styles, Fonts } from '../../constants';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
  secureTextEntry?: boolean;
  required?: boolean;
}

const Input: React.FC<InputProps> = ({
  label,
  error,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  inputStyle,
  labelStyle,
  errorStyle,
  secureTextEntry = false,
  required = false,
  ...textInputProps
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(!secureTextEntry);

  const inputStyles: TextStyle[] = [styles.input];
  const containerStyles: ViewStyle[] = [styles.container];

  // Apply focus state
  if (isFocused) {
    inputStyles.push(styles.inputFocused);
  }

  // Apply error state
  if (error) {
    inputStyles.push(styles.inputError);
  }

  // Apply custom styles
  if (inputStyle) inputStyles.push(inputStyle as TextStyle);
  if (containerStyle) containerStyles.push(containerStyle as ViewStyle);

  const handleFocus = () => {
    setIsFocused(true);
    textInputProps.onFocus?.(null as any);
  };

  const handleBlur = () => {
    setIsFocused(false);
    textInputProps.onBlur?.(null as any);
  };

  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  const renderLeftIcon = () => {
    if (!leftIcon) return null;
    return (
      <Ionicons
        name={leftIcon}
        size={20}
        color={isFocused ? Colors.primary : Colors.textSecondary}
        style={styles.leftIcon as TextStyle}
      />
    );
  };

  const renderRightIcon = () => {
    if (secureTextEntry) {
      return (
        <TouchableOpacity onPress={togglePasswordVisibility} style={styles.rightIcon}>
          <Ionicons
            name={isPasswordVisible ? 'eye-off' : 'eye'}
            size={20}
            color={Colors.textSecondary}
            style={styles.rightIcon as TextStyle}
          />
        </TouchableOpacity>
      );
    }

    if (rightIcon) {
      return (
        <TouchableOpacity
          onPress={onRightIconPress}
          style={styles.rightIcon}
          disabled={!onRightIconPress}
        >
          <Ionicons
            name={rightIcon}
            size={20}
            color={isFocused ? Colors.primary : Colors.textSecondary}
            style={styles.rightIcon as TextStyle}
          />
        </TouchableOpacity>
      );
    }

    return null;
  };

  return (
    <View style={containerStyles}>
      {label && (
        <Text style={[styles.label, labelStyle]}>
          {label}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
      )}
      
      <View style={styles.inputContainer}>
        {renderLeftIcon()}
        
        <TextInput
          style={inputStyles}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholderTextColor={Colors.textTertiary}
          {...textInputProps}
        />
        
        {renderRightIcon()}
      </View>
      
      {error && (
        <Text style={[styles.errorText, errorStyle]}>{error}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Layout.spacing.medium,
  } as ViewStyle,
  label: {
    fontSize: Layout.fontSize.small,
    color: Colors.textSecondary,
    marginBottom: Layout.spacing.xs,
    fontFamily: Fonts.primary.medium,
  } as TextStyle,
  required: {
    color: Colors.error,
  } as TextStyle,
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Layout.borderRadius.medium,
    backgroundColor: Colors.surface,
    ...Layout.shadow.small,
  } as ViewStyle,
  input: {
    flex: 1,
    height: Layout.inputHeight,
    paddingHorizontal: Layout.spacing.medium,
    fontSize: Layout.fontSize.medium,
    color: Colors.text,
    fontFamily: Fonts.primary.regular,
  } as TextStyle,
  inputFocused: {
    borderColor: Colors.primary,
  } as TextStyle,
  inputError: {
    borderColor: Colors.error,
  } as TextStyle,
  leftIcon: {
    marginLeft: Layout.spacing.medium,
    marginRight: Layout.spacing.small,
  } as ViewStyle,
  rightIcon: {
    marginRight: Layout.spacing.medium,
    marginLeft: Layout.spacing.small,
  } as ViewStyle,
  errorText: {
    fontSize: Layout.fontSize.xs,
    color: Colors.error,
    marginTop: Layout.spacing.xs,
    fontFamily: Fonts.primary.regular,
  } as TextStyle,
});

export default Input; 