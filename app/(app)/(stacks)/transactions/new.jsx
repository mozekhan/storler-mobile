// app/(app)/(stacks)/transactions/new.jsx
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import { ScreenPermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';
import { colors } from '../../../../constants/tokens';

function NewTransactionRedirectInner() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/(app)/(tabs)/sales');
  }, [router]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <StorlerLoader />
    </View>
  );
}

export default function NewTransactionRedirectScreen() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.TRANSACTION_CREATE]}
      title="Cannot Create Sale"
      message="Your current role does not have permission to create sales transactions. Contact your business administrator for assistance."
    >
      <NewTransactionRedirectInner />
    </ScreenPermissionGuard>
  );
}
