import { Stack } from 'expo-router';

export default function TransactionDetailLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Transaction Details' }} />
      <Stack.Screen name="items" options={{ title: 'Transaction Items' }} />
      <Stack.Screen name="payments" options={{ title: 'Payments' }} />
      <Stack.Screen name="receipts" options={{ title: 'Receipts' }} />
      <Stack.Screen name="timeline" options={{ title: 'Timeline' }} />
    </Stack>
  );
}
