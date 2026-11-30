// app/(app)/(stacks)/product-fields/_layout.jsx
import { Stack } from 'expo-router';

export default function ProductFieldsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="product" />
      <Stack.Screen name="pricing" />
      <Stack.Screen name="[entity]/edit" />
    </Stack>
  );
}