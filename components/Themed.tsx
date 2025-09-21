/**
 * Themed components that work with the new theming system
 */

import { Text as DefaultText, View as DefaultView, StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useTheme } from './ThemeWrapper';

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps & DefaultText['props'];
export type ViewProps = ThemeProps & DefaultView['props'];

/**
 * Hook to get a color from the current theme
 */
export function useThemeColor(colorName: keyof ReturnType<typeof useTheme>['theme']) {
  const { theme } = useTheme();
  return theme[colorName];
}

/**
 * A text component that automatically uses the theme's text color
 */
export function Text({ style, lightColor, darkColor, ...otherProps }: TextProps) {
  const { theme, isDark } = useTheme();
  const color = isDark ? darkColor || lightColor || theme.text : lightColor || theme.text;
  
  return <DefaultText style={[{ color }, style as StyleProp<TextStyle>]} {...otherProps} />;
}

/**
 * A view component that automatically uses the theme's background color
 */
export function View({ style, lightColor, darkColor, ...otherProps }: ViewProps) {
  const { theme, isDark } = useTheme();
  const backgroundColor = isDark ? darkColor || lightColor || theme.background : lightColor || theme.background;
  
  return <DefaultView style={[{ backgroundColor }, style as StyleProp<ViewStyle>]} {...otherProps} />;
}

/**
 * A container component that provides a surface color
 */
export function Surface({ style, lightColor, darkColor, ...otherProps }: ViewProps) {
  const { theme, isDark } = useTheme();
  const backgroundColor = isDark ? darkColor || lightColor || theme.surface : lightColor || theme.surface;
  
  return <DefaultView style={[{ backgroundColor }, style as StyleProp<ViewStyle>]} {...otherProps} />;
}
