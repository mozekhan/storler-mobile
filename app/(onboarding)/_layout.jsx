// app/(onboarding)/_layout.jsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, Redirect, useRouter } from 'expo-router';
import { LogOut } from 'lucide-react-native';
import StorlerLoader from '../../components/ui/StorlerLoader';
import { useAuth } from '../../hooks/useAuth';
import useAuthStore from '../../stores/authStore';
import { colors } from '../../constants/tokens';

export default function OnboardingLayout() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <StorlerLoader message="Loading onboarding…" />
      </View>
    );
  }

  if (!user || !isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  const handleBackToLogin = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await useAuthStore.getState().logout();
    } catch (_) {
    } finally {
      setSigningOut(false);
      router.replace('/(auth)/login');
    }
  };

  return (
    <View style={styles.root}>
      {/* Always-available escape bar so users can never be trapped on an onboarding screen */}
      <SafeAreaView edges={['top']} style={styles.topSafe}>
        <View style={styles.escapeBar}>
          <Text style={styles.escapeHint} numberOfLines={1}>
            Setup Workspace
          </Text>
          <TouchableOpacity
            onPress={handleBackToLogin}
            disabled={signingOut}
            style={styles.backToLoginBtn}
            accessibilityRole="button"
            accessibilityLabel="Back to Login"
          >
            <LogOut size={14} color={colors.primary} />
            <Text style={styles.backToLoginText}>
              {signingOut ? 'Signing out…' : 'Back to Login'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <View style={{ flex: 1 }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="welcome" />
          <Stack.Screen name="business" />
          <Stack.Screen name="store" />
          <Stack.Screen name="complete" />
        </Stack>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topSafe: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  escapeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  escapeHint: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray?.[700] || '#334155',
  },
  backToLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.primarySoft || '#EEF2FF',
  },
  backToLoginText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primary || '#5145CD',
  },
});
