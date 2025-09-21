import { Stack } from 'expo-router';

export default function CustomerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="menu" />
      <Stack.Screen name="product" />
      <Stack.Screen name="checkout" />
      <Stack.Screen name="orders" />
    </Stack>
  );
}