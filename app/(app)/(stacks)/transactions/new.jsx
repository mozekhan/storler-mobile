// app/(app)/(stacks)/transactions/new.jsx
import React, { useEffect } from 'react';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../../../constants/tokens';

/**
 * Redirects legacy New Transaction route directly into the Universal Pricing Engine POS tab
 * so all mobile sales enforce authoritative backend pricing, approvals, and snapshots.
 */
export default function NewTransactionRedirectScreen() {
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
