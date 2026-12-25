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
      <Stack.Screen name="reports" options={{ title: 'Reports' }} />
      <Stack.Screen name="stores" options={{ title: 'Stores' }} />
      <Stack.Screen name="users" options={{ title: 'Users' }} />
      <Stack.Screen name="payments" options={{ title: 'Payments' }} />
      <Stack.Screen name="receipts" options={{ title: 'Receipts' }} />
      <Stack.Screen name="expenses/index" options={{ title: 'Expenses' }} />
      <Stack.Screen name="subscription" options={{ headerShown: false }} />
      <Stack.Screen name="product-fields" options={{ headerShown: false }} />
      <Stack.Screen name="pricing/index" options={{ headerShown: false }} />
      <Stack.Screen name="customers/index" options={{ headerShown: false }} />
      <Stack.Screen name="documents/index" options={{ headerShown: false }} />
      <Stack.Screen name="documents/studio" options={{ headerShown: false }} />
      <Stack.Screen name="documents/catalogues" options={{ headerShown: false }} />
      <Stack.Screen name="documents/quotations" options={{ headerShown: false }} />
      <Stack.Screen name="support/index" options={{ headerShown: false }} />
    </Stack>
  );
}