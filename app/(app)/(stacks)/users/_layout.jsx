// app/(app)/(stacks)/users/_layout.jsx
import React from 'react';
import { Stack } from 'expo-router';
import { ScreenPermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';

export default function StaffLayout() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.USER_CREATE, Permissions.USER_UPDATE, Permissions.STORE_MANAGE]}
      title="Permission Restricted"
      message="Your current role does not have permission to manage staff members. Contact your business administrator if you need access to this functionality."
    >
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="new" />
        <Stack.Screen name="[id]/detail" />
        <Stack.Screen name="[id]/edit" />
      </Stack>
    </ScreenPermissionGuard>
  );
}
