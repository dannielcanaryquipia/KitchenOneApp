import React from 'react';
import { StyleSheet, View, Switch } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../contexts/ThemeContext';

const ThemeToggle = () => {
  const { theme, isDark, toggleTheme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.surfaceVariant }]}>
      <MaterialIcons 
        name="light-mode" 
        size={20} 
        color={isDark ? '#888' : theme.warning} 
      />
      <Switch
        value={isDark}
        onValueChange={toggleTheme}
        trackColor={{ false: '#767577', true: '#81b0ff' }}
        thumbColor={isDark ? '#f5dd4b' : '#f4f3f4'}
        style={styles.switch}
      />
      <MaterialIcons 
        name="dark-mode" 
        size={20} 
        color={isDark ? theme.text : '#888'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
  },
  switch: {
    marginHorizontal: 8,
  },
});

export default ThemeToggle;
