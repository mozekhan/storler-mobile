// app/(app)/(stacks)/payments/_layout.jsx
import { Stack } from 'expo-router';

export default function PaymentsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]/index" />
      <Stack.Screen name="[id]/detail" />
      <Stack.Screen name="[id]/refund" />
    </Stack>
  );
}
