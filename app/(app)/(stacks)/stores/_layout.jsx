// app/(app)/(stacks)/stores/_layout.jsx
import React from 'react';
import { Stack } from 'expo-router';
import { ScreenPermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';

export default function StoreLayout() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.STORE_MANAGE, Permissions.STORE_VIEW_ALL]}
      title="Restricted Action"
      message="Your current role does not permit you to manage stores or store settings. Contact your business administrator for assistance."
    >
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="new" />
        <Stack.Screen name="[id]/index" />
        <Stack.Screen name="[id]/edit" />
      </Stack>
    </ScreenPermissionGuard>
  );
}
