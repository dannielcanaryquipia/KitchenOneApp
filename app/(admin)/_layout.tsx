import { Stack } from 'expo-router';

export default function AdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="delivery" />
      <Stack.Screen name="inventory" />
      <Stack.Screen name="orders/[id]" />
      <Stack.Screen name="orders/index" />
      <Stack.Screen name="products/[id]" />
      <Stack.Screen name="products/index" />
      <Stack.Screen name="products/new" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="users" />
    </Stack>
  );
}