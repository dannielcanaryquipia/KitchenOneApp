import React from 'react';
import { Image, ImageProps, StyleSheet } from 'react-native';

interface OptimizedImageProps extends ImageProps {
  // Add any custom props you need
}

const OptimizedImage: React.FC<OptimizedImageProps> = ({
  source,
  style,
  ...rest
}) => {
  return (
    <Image
      source={source}
      style={[styles.image, style]}
      resizeMode="cover"
      {...rest}
    />
  );
};

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: '100%',
  },
});

export default OptimizedImage;
