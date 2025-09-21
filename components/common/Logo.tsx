import React from 'react';
import { Image, ImageStyle, StyleSheet } from 'react-native';
import { Colors } from '../../constants';

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  style?: ImageStyle;
}

export default function Logo({ size = 'medium', style }: LogoProps) {
  const getSize = () => {
    switch (size) {
      case 'small':
        return { width: 80, height: 40 };
      case 'large':
        return { width: 200, height: 100 };
      default:
        return { width: 120, height: 60 };
    }
  };

  return (
    <Image
      source={require('../../assets/images/kitchenone_logo.png')}
      style={[styles.logo, getSize(), style]}
      resizeMode="contain"
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    alignSelf: 'center',
  },
}); 