import React from 'react';
import { Text, TextStyle, StyleSheet } from 'react-native';
import { Colors, Fonts } from '../../constants';

interface TitleProps {
  children: React.ReactNode;
  variant?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  style?: TextStyle;
  color?: string;
}

export default function Title({ 
  children, 
  variant = 'h1', 
  style, 
  color = Colors.text 
}: TitleProps) {
  const getVariantStyle = (): TextStyle => {
    switch (variant) {
      case 'h1':
        return {
          fontSize: 32,
          fontFamily: Fonts.display.regular,
          lineHeight: 40,
        };
      case 'h2':
        return {
          fontSize: 28,
          fontFamily: Fonts.display.regular,
          lineHeight: 36,
        };
      case 'h3':
        return {
          fontSize: 24,
          fontFamily: Fonts.display.regular,
          lineHeight: 32,
        };
      case 'h4':
        return {
          fontSize: 20,
          fontFamily: Fonts.display.regular,
          lineHeight: 28,
        };
      case 'h5':
        return {
          fontSize: 18,
          fontFamily: Fonts.display.regular,
          lineHeight: 24,
        };
      case 'h6':
        return {
          fontSize: 16,
          fontFamily: Fonts.display.regular,
          lineHeight: 20,
        };
      default:
        return {
          fontSize: 32,
          fontFamily: Fonts.display.regular,
          lineHeight: 40,
        };
    }
  };

  return (
    <Text style={[styles.title, getVariantStyle(), { color }, style]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  title: {
    fontWeight: '400',
  },
}); 