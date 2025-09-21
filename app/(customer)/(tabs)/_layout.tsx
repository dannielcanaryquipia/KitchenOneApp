import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../../constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function CustomerTabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary, // Yellow for active
        tabBarInactiveTintColor: Colors.white, // White for inactive
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#1A1A1A', // Dark/black background
          borderTopColor: '#333333', // Dark border
          borderTopWidth: 1,
          height: 60 + insets.bottom, // Fixed height plus safe area
          paddingBottom: insets.bottom, // Only safe area padding
          paddingTop: 8,
        },
        tabBarItemStyle: {
          flex: 1, // Evenly distribute icons
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
          color: Colors.white, // White text for labels
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }: { color: string }) => <Ionicons name="home" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: ({ color }: { color: string }) => <Ionicons name="cart" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: 'Saved',
          tabBarIcon: ({ color }: { color: string }) => <Ionicons name="heart" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }: { color: string }) => <Ionicons name="person" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}