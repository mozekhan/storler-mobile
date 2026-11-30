import React from 'react';
import { Stack } from 'expo-router';
import { Colors } from '../../../constants/theme';

export default function StacksLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="transactions" options={{ title: 'Transactions' }} />
      <Stack.Screen name="products" options={{ title: 'Products' }} />
      <Stack.Screen name="inventory/index" options={{ title: 'Inventory Management' }} />
      <Stack.Screen name="reports/index" options={{ title: 'Reports' }} />
      <Stack.Screen name="stores/index" options={{ title: 'Stores' }} />
      <Stack.Screen name="users/index" options={{ title: 'Users' }} />
      <Stack.Screen name="payments/index" options={{ title: 'Payments' }} />
      <Stack.Screen name="receipts/index" options={{ title: 'Receipts' }} />
      <Stack.Screen name="expenses/index" options={{ title: 'Expenses' }} />
      <Stack.Screen name="subscription" options={{ headerShown: false }} />
      <Stack.Screen name="product-fields" options={{ headerShown: false }} />
    </Stack>
  );
}