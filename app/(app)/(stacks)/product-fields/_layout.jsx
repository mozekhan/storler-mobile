// app/(app)/(stacks)/product-fields/_layout.jsx
import React from 'react';
import { Stack } from 'expo-router';
import { ScreenPermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';

export default function ProductFieldsLayout() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.PRODUCT_UPDATE, Permissions.STORE_MANAGE]}
      title="Access Restricted"
      message="Your current role does not permit configuring custom product or pricing fields. Contact your business administrator for assistance."
    >
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="product" />
        <Stack.Screen name="pricing" />
        <Stack.Screen name="[entity]/edit" />
      </Stack>
    </ScreenPermissionGuard>
  );
}
