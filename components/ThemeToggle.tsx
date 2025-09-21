import React from 'react';
import { StyleSheet, Switch, View, StyleProp, ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  style?: StyleProp<ViewStyle>;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ style }) => {
  const { theme, isDark, toggleTheme } = useTheme();

  return (
    <View 
      style={[
        styles.container, 
        { 
          backgroundColor: theme.surfaceVariant,
          shadowColor: theme.shadow,
        },
        style
      ]}
    >
      <MaterialIcons 
        name="light-mode" 
        size={20} 
        color={isDark ? theme.textTertiary : theme.warning} 
      />
      <Switch
        value={isDark}
        onValueChange={toggleTheme}
        trackColor={{ 
          false: theme.border, 
          true: theme.accentLight 
        }}
        thumbColor={isDark ? theme.primary : theme.surface}
        style={styles.switch}
      />
      <MaterialIcons 
        name="dark-mode" 
        size={20} 
        color={isDark ? theme.primary : theme.textTertiary}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 20,
    margin: 4,
    elevation: 2,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  switch: {
    marginHorizontal: 8,
  },
});

export default ThemeToggle;
