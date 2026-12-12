// app/(onboarding)/_layout.jsx
import React from 'react';
import StorlerLoader from '../../components/ui/StorlerLoader';
import { View, ActivityIndicator } from 'react-native';
import { Stack, Redirect } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import { colors } from '../../constants/tokens';

export default function OnboardingLayout() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <StorlerLoader />
      </View>
    );
  }

  if (!user || !isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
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
  );
}