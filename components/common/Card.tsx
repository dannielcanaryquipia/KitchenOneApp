import React from 'react';
import { View, StyleSheet, ViewStyle, TouchableOpacity, StyleProp } from 'react-native';
import { Colors, Layout } from '../../constants';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'default' | 'elevated' | 'outlined' | 'flat';
  onPress?: () => void;
  disabled?: boolean;
}

const Card: React.FC<CardProps> = ({
  children,
  style,
  variant = 'default',
  onPress,
  disabled = false,
}) => {
  // Get base styles based on variant
  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: Colors.surface,
          ...Layout.shadow.large,
        };
      case 'outlined':
        return {
          backgroundColor: Colors.surface,
          borderWidth: 1,
          borderColor: Colors.border,
        };
      case 'flat':
        return {
          backgroundColor: Colors.surfaceVariant,
        };
      default:
        return {
          backgroundColor: Colors.surface,
          ...Layout.shadow.medium,
        };
    }
  };

  const baseStyle: ViewStyle = {
    borderRadius: Layout.borderRadius.medium,
    padding: Layout.cardPadding,
    marginVertical: Layout.spacing.small,
    ...getVariantStyle(),
  };

  if (onPress) {
    return (
      <TouchableOpacity
        style={[baseStyle, style]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.8}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View style={[baseStyle, style]}>
      {children}
    </View>
  );
};

export default Card; 