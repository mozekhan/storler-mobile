import React, { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Buffer } from 'buffer';

import { ThemeProvider } from '../context/ThemeContext';
import useAuthStore from '../stores/authStore';
import {
  registerForPushNotifications,
  resolveNotificationRoute,
} from '../services/pushNotificationService';

global.Buffer = global.Buffer || Buffer;

export default function RootLayout() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    useAuthStore.getState().initialize();
  }, []);

  // Register device push token whenever authenticated session is ready
  useEffect(() => {
    if (isAuthenticated) {
      registerForPushNotifications().catch(() => {});
    }
  }, [isAuthenticated]);

  // Listen for notification taps (background & cold start) and deep-link safely
  useEffect(() => {
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data || {};
      const target = resolveNotificationRoute(data);
      if (target && useAuthStore.getState().isAuthenticated) {
        router.push(target);
      }
    });

    Notifications.getLastNotificationResponseAsync()
      .then((lastResponse) => {
        if (!lastResponse) return;
        const data = lastResponse?.notification?.request?.content?.data || {};
        const target = resolveNotificationRoute(data);
        if (target && useAuthStore.getState().isAuthenticated) {
          router.push(target);
        }
      })
      .catch(() => {});

    return () => {
      responseSub.remove();
    };
  }, [router]);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        {/* <AuthProvider> */}
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(onboarding)" />
            <Stack.Screen name="(app)" />
            <Stack.Screen name="(admin)" />
          </Stack>
        {/* </AuthProvider> */}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}