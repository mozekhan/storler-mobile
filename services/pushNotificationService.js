import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

const PUSH_TOKEN_STORAGE_KEY = 'storler_expo_push_token';

// Guards against concurrent / re-entrant registration loops (e.g. Android addPushTokenListener
// firing synchronously whenever getExpoPushTokenAsync() internally queries FCM).
let inFlightRegistration = null;
let isFetchingExpoToken = false;
let lastRegisteredKey = null;
let lastRegisteredAt = 0;
let lastNativeDeviceToken = null;
const MIN_RE_REGISTER_INTERVAL_MS = 30 * 1000;

export function isPushRegistrationBusy() {
  return Boolean(inFlightRegistration || isFetchingExpoToken);
}

export function hasNativeTokenChanged(incomingToken) {
  const next = typeof incomingToken === 'string' ? incomingToken : incomingToken?.data;
  if (!next) return false;
  if (!lastNativeDeviceToken) {
    lastNativeDeviceToken = next;
    return false;
  }
  if (lastNativeDeviceToken === next) return false;
  lastNativeDeviceToken = next;
  return true;
}

// Configure foreground notification display globally
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function ensureAndroidChannels() {
  if (Platform.OS !== 'android') return;
  await Promise.all([
    Notifications.setNotificationChannelAsync('default', {
      name: 'General Notifications',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#4F46E5',
    }),
    Notifications.setNotificationChannelAsync('alerts', {
      name: 'Security & Critical Alerts',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 300, 150, 300],
      lightColor: '#DC2626',
    }),
    Notifications.setNotificationChannelAsync('approvals', {
      name: 'Price & Discount Approvals',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 200, 250],
      lightColor: '#D97706',
    }),
    Notifications.setNotificationChannelAsync('sales', {
      name: 'Sales & Inventory Updates',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#059669',
    }),
  ]);
}

export async function getPushPermissionStatus() {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status;
  } catch (_) {
    return 'undetermined';
  }
}

/**
 * Request push permissions (on physical devices), obtain Expo push token,
 * and register it with the authenticated Storler backend.
 * Deduplicates concurrent calls and skips redundant POSTs when token + context are unchanged.
 */
export async function registerForPushNotifications({
  businessId = null,
  storeId = null,
  force = false,
} = {}) {
  if (inFlightRegistration) {
    return inFlightRegistration;
  }

  inFlightRegistration = (async () => {
    try {
      if (!Device.isDevice) {
        return { skipped: true, reason: 'PHYSICAL_DEVICE_REQUIRED' };
      }

      await ensureAndroidChannels();

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        return { granted: false, status: finalStatus };
      }

      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ||
        Constants?.easConfig?.projectId;
      if (!projectId) {
        return { skipped: true, reason: 'MISSING_EAS_PROJECT_ID' };
      }

      // On Android, Expo push tokens require Firebase (googleServicesFile) to be configured.
      // Skip silently in dev/Expo Go when google-services.json is not yet present.
      if (Platform.OS === 'android' && !Constants?.expoConfig?.android?.googleServicesFile) {
        return { skipped: true, reason: 'FCM_NOT_CONFIGURED' };
      }

      isFetchingExpoToken = true;
      let tokenRes;
      try {
        tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
      } finally {
        // Keep guard briefly while native token event queue drains
        setTimeout(() => {
          isFetchingExpoToken = false;
        }, 500);
      }

      const expoPushToken = tokenRes?.data;
      if (!expoPushToken) return { skipped: true, reason: 'NO_TOKEN' };

      const regKey = `${expoPushToken}::${businessId || ''}::${storeId || ''}`;
      if (
        !force &&
        lastRegisteredKey === regKey &&
        Date.now() - lastRegisteredAt < MIN_RE_REGISTER_INTERVAL_MS
      ) {
        return { granted: true, expoPushToken, deduplicated: true };
      }

      await AsyncStorage.setItem(PUSH_TOKEN_STORAGE_KEY, expoPushToken);

      await api.post('/notifications/devices/register', {
        expoPushToken,
        platform: Platform.OS,
        deviceName: Device.deviceName || Device.modelName || Platform.OS,
        appVersion: Constants?.expoConfig?.version || '1.0.0',
      });

      lastRegisteredKey = regKey;
      lastRegisteredAt = Date.now();

      return { granted: true, expoPushToken };
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.includes('FirebaseApp') || msg.includes('googleServicesFile') || msg.includes('Firebase Messaging')) {
        return { skipped: true, reason: 'FCM_NOT_CONFIGURED' };
      }
      console.warn('[PushNotificationService] Registration skipped/failed:', msg);
      return { error: msg || 'Registration failed' };
    } finally {
      inFlightRegistration = null;
    }
  })();

  return inFlightRegistration;
}

/**
 * Deactivate this device's push token on logout BEFORE clearing auth tokens.
 */
export async function unregisterPushNotifications() {
  lastRegisteredKey = null;
  lastRegisteredAt = 0;
  try {
    const token = await AsyncStorage.getItem(PUSH_TOKEN_STORAGE_KEY);
    if (token) {
      await api.post('/notifications/devices/unregister', { expoPushToken: token }).catch(() => {});
      await AsyncStorage.removeItem(PUSH_TOKEN_STORAGE_KEY);
    }
  } catch (_) {}
}

/**
 * Resolve deep-link target route from a tapped push notification payload.
 */
export function resolveNotificationRoute(data = {}) {
  if (!data || typeof data !== 'object') return '/(app)/(stacks)/notifications';
  if (data.eventType === 'PRICE_OVERRIDE_REQUESTED' || data.eventType === 'PRICE_OVERRIDE_DECIDED') {
    return '/(app)/(stacks)/pricing';
  }
  if (data.entityType === 'Transaction' && data.entityId) {
    return `/(app)/(stacks)/transactions/${data.entityId}`;
  }
  if (data.entityType === 'Product' && data.entityId) {
    return `/(app)/(stacks)/products/${data.entityId}`;
  }
  if (data.entityType === 'Inventory' && data.entityId) {
    return `/(app)/(stacks)/inventory/${data.entityId}/detail`;
  }
  if (data.category === 'BILLING') {
    return '/(app)/(stacks)/subscription';
  }
  return '/(app)/(stacks)/notifications';
}

export default {
  getPushPermissionStatus,
  registerForPushNotifications,
  unregisterPushNotifications,
  resolveNotificationRoute,
};
