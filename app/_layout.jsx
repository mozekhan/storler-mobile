import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Buffer } from 'buffer';

import { ThemeProvider } from '../context/ThemeContext';
import useAuthStore from '../stores/authStore';
import StorlerLogo from '../components/ui/StorlerLogo';
import UpgradeModal from '../components/ui/UpgradeModal';
import ToastHost from '../components/ui/ToastHost';
import GlobalAlertModal, { installGlobalAlertOverride } from '../components/ui/GlobalAlertModal';

installGlobalAlertOverride();
import {
  registerForPushNotifications,
  resolveNotificationRoute,
  isPushRegistrationBusy,
  hasNativeTokenChanged,
} from '../services/pushNotificationService';
import socketService from '../services/socket';

global.Buffer = global.Buffer || Buffer;

/**
 * Global Expo Router ErrorBoundary — prevents uncaught render errors from hard-crashing to OS home.
 */
export function ErrorBoundary({ error, retry }) {
  return (
    <View style={ebStyles.root}>
      <StatusBar style="light" />
      <StorlerLogo variant="icon" size={64} theme="dark" />
      <Text style={ebStyles.title}>Something went wrong</Text>
      <Text style={ebStyles.body}>
        {__DEV__ && error?.message
          ? error.message
          : 'An unexpected error occurred. Tap below to reload your workspace safely.'}
      </Text>
      <TouchableOpacity style={ebStyles.btn} onPress={retry} accessibilityRole="button">
        <Text style={ebStyles.btnText}>Reload App</Text>
      </TouchableOpacity>
    </View>
  );
}

const ebStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 8,
  },
  body: {
    fontSize: 13.5,
    color: '#CBD5E1',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  btn: {
    marginTop: 12,
    backgroundColor: '#10B981',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  btnText: {
    color: '#0F172A',
    fontWeight: '800',
    fontSize: 14,
  },
});

export default function RootLayout() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const activeBusinessId = useAuthStore((s) => s.activeBusiness?._id || null);
  const currentStoreId = useAuthStore((s) => s.currentStore?._id || s.currentStore || null);
  const pendingNotificationRouteRef = useRef(null);

  useEffect(() => {
    useAuthStore.getState().initialize();
  }, []);

  // Register/refresh device push token & manage real-time Socket.IO room lifecycle
  useEffect(() => {
    if (isAuthenticated) {
      registerForPushNotifications({
        businessId: activeBusinessId,
        storeId: currentStoreId,
      }).catch(() => {});
      socketService.switchContext({ businessId: activeBusinessId, storeId: currentStoreId });
      if (pendingNotificationRouteRef.current) {
        const target = pendingNotificationRouteRef.current;
        pendingNotificationRouteRef.current = null;
        setTimeout(() => {
          router.push(target);
        }, 250);
      }
    } else {
      socketService.disconnect();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, activeBusinessId, currentStoreId]);

  // Listen for OS push token rotation — ignore events emitted by our own getExpoPushTokenAsync() call
  useEffect(() => {
    if (!Notifications.addPushTokenListener) return undefined;
    const tokenSub = Notifications.addPushTokenListener((pushToken) => {
      if (isPushRegistrationBusy()) return;
      if (!hasNativeTokenChanged(pushToken)) return;
      const state = useAuthStore.getState();
      if (state.isAuthenticated) {
        registerForPushNotifications({
          businessId: state.activeBusiness?._id || null,
          storeId: state.currentStore?._id || state.currentStore || null,
          force: true,
        }).catch(() => {});
      }
    });
    return () => {
      tokenSub?.remove?.();
    };
  }, []);

  // Listen for notification taps (background & cold start) and deep-link safely
  useEffect(() => {
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data || {};
      const target = resolveNotificationRoute(data);
      if (!target) return;
      if (useAuthStore.getState().isAuthenticated) {
        router.push(target);
      } else {
        pendingNotificationRouteRef.current = target;
      }
    });

    Notifications.getLastNotificationResponseAsync()
      .then((lastResponse) => {
        if (!lastResponse) return;
        const data = lastResponse?.notification?.request?.content?.data || {};
        const target = resolveNotificationRoute(data);
        if (!target) return;
        if (useAuthStore.getState().isAuthenticated) {
          router.push(target);
        } else {
          // Queue until authStore.initialize() resolves isAuthenticated
          pendingNotificationRouteRef.current = target;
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
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(app)" />
          <Stack.Screen name="(admin)" />
        </Stack>
        <UpgradeModal />
        <GlobalAlertModal />
        <ToastHost />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
