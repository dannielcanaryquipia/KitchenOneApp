import { Stack } from 'expo-router';
import { Colors } from '../../constants';

export default function DeliveryLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hide default headers to prevent duplicates
        contentStyle: { backgroundColor: Colors.background },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="order/[id]"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="profile"
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
} 