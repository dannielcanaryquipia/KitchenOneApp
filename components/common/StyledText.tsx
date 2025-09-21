import React from 'react';
import { Text, TextStyle, StyleSheet } from 'react-native';
import { Colors, Fonts } from '../../constants';

interface StyledTextProps {
  children: React.ReactNode;
  variant?: 'body' | 'body2' | 'caption' | 'overline' | 'button';
  weight?: 'light' | 'regular' | 'medium' | 'semiBold' | 'bold';
  style?: TextStyle;
  color?: string;
}

export default function StyledText({ 
  children, 
  variant = 'body', 
  weight = 'regular',
  style, 
  color = Colors.text 
}: StyledTextProps) {
  const getVariantStyle = (): TextStyle => {
    switch (variant) {
      case 'body':
        return {
          fontSize: 16,
          lineHeight: 24,
        };
      case 'body2':
        return {
          fontSize: 14,
          lineHeight: 20,
        };
      case 'caption':
        return {
          fontSize: 12,
          lineHeight: 16,
        };
      case 'overline':
        return {
          fontSize: 10,
          lineHeight: 14,
          textTransform: 'uppercase' as const,
          letterSpacing: 1.5,
        };
      case 'button':
        return {
          fontSize: 14,
          lineHeight: 20,
          textTransform: 'uppercase' as const,
          letterSpacing: 1.25,
        };
      default:
        return {
          fontSize: 16,
          lineHeight: 24,
        };
    }
  };

  const getWeightStyle = (): TextStyle => {
    switch (weight) {
      case 'light':
        return { fontFamily: Fonts.primary.light };
      case 'medium':
        return { fontFamily: Fonts.primary.medium };
      case 'semiBold':
        return { fontFamily: Fonts.primary.semiBold };
      case 'bold':
        return { fontFamily: Fonts.primary.bold };
      default:
        return { fontFamily: Fonts.primary.regular };
    }
  };

  return (
    <Text style={[
      styles.text, 
      getVariantStyle(), 
      getWeightStyle(), 
      { color }, 
      style
    ]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    // Base text styles
  },
}); 