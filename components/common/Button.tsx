import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle, ActivityIndicator } from 'react-native';
import { Colors, Layout, Styles, Fonts } from '../../constants';

interface ButtonProps {
  title: string;
  onPress: () => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  style,
  textStyle,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  fullWidth = false,
}) => {
  const buttonStyles: ViewStyle[] = [styles.button];
  const textStyles: TextStyle[] = [styles.buttonText];

  // Apply variant styles
  switch (variant) {
    case 'primary':
      buttonStyles.push(styles.primaryButton);
      textStyles.push(styles.primaryButtonText);
      break;
    case 'secondary':
      buttonStyles.push(styles.secondaryButton);
      textStyles.push(styles.secondaryButtonText);
      break;
    case 'outline':
      buttonStyles.push(styles.outlineButton);
      textStyles.push(styles.outlineButtonText);
      break;
    case 'ghost':
      buttonStyles.push(styles.ghostButton);
      textStyles.push(styles.ghostButtonText);
      break;
  }

  // Apply size styles
  switch (size) {
    case 'small':
      buttonStyles.push(styles.smallButton);
      textStyles.push(styles.smallButtonText);
      break;
    case 'large':
      buttonStyles.push(styles.largeButton);
      textStyles.push(styles.largeButtonText);
      break;
  }

  // Apply disabled styles
  if (disabled || loading) {
    buttonStyles.push(styles.disabledButton);
    textStyles.push(styles.disabledButtonText);
  }

  // Apply full width
  if (fullWidth) {
    buttonStyles.push(styles.fullWidth);
  }

  // Apply custom styles
  if (style) buttonStyles.push(style as ViewStyle);
  if (textStyle) textStyles.push(textStyle as TextStyle);

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'outline' || variant === 'ghost' ? Colors.primary : Colors.white}
        />
      ) : (
        <Text style={textStyles}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: Layout.borderRadius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Layout.spacing.large,
    marginVertical: Layout.spacing.small,
    ...Layout.shadow.small,
  } as ViewStyle,
  buttonText: {
    fontSize: Layout.fontSize.medium,
    fontFamily: Fonts.primary.semiBold,
  } as TextStyle,
  // Variant styles
  primaryButton: {
    backgroundColor: Colors.primary,
    height: Layout.buttonHeight,
  } as ViewStyle,
  primaryButtonText: {
    color: Colors.white,
  } as TextStyle,
  secondaryButton: {
    backgroundColor: Colors.secondary,
    height: Layout.buttonHeight,
  } as ViewStyle,
  secondaryButtonText: {
    color: Colors.white,
  } as TextStyle,
  outlineButton: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#000000',
    height: Layout.buttonHeight,
    borderRadius: Layout.borderRadius.medium,
  } as ViewStyle,
  outlineButtonText: {
    color: Colors.white,
    fontFamily: Fonts.primary.medium,
  } as TextStyle,
  ghostButton: {
    backgroundColor: '#000000',
    height: Layout.buttonHeight,
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: Layout.borderRadius.medium,
  } as ViewStyle,
  ghostButtonText: {
    color: Colors.white,
    fontFamily: Fonts.primary.medium,
  } as TextStyle,
  // Size styles
  smallButton: {
    height: 36,
    paddingHorizontal: Layout.spacing.medium,
  } as ViewStyle,
  smallButtonText: {
    fontSize: Layout.fontSize.small,
    fontFamily: Fonts.primary.semiBold,
  } as TextStyle,
  largeButton: {
    height: 56,
    paddingHorizontal: Layout.spacing.xl,
  } as ViewStyle,
  largeButtonText: {
    fontSize: Layout.fontSize.large,
    fontFamily: Fonts.primary.semiBold,
  } as TextStyle,
  // State styles
  disabledButton: {
    backgroundColor: Colors.border,
    borderColor: Colors.border,
    opacity: 0.6,
  } as ViewStyle,
  disabledButtonText: {
    color: Colors.textSecondary,
  } as TextStyle,
  // Layout styles
  fullWidth: {
    width: '100%',
  } as ViewStyle,
});

export default Button; 