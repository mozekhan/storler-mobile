// app/(app)/(stacks)/subscription/_layout.jsx
import React from 'react';
import { Stack } from 'expo-router';
import { ScreenPermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';

export default function SubscriptionLayout() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.STORE_MANAGE, Permissions.ACCOUNTING_READ]}
      title="Billing Access Restricted"
      message="Your current role does not have permission to view or manage subscription plans and billing. Contact your business administrator for assistance."
    >
      <Stack screenOptions={{ headerShown: false }} />
    </ScreenPermissionGuard>
  );
}
