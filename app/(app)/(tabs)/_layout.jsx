import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Tabs, useRouter, useFocusEffect } from 'expo-router';
import {
  TouchableOpacity,
  Platform,
  View,
  Text,
  StyleSheet,
  Animated,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  Home,
  Scan,
  ShoppingCart,
  CreditCard,
  Package,
  User,
  Bell,
} from 'lucide-react-native';
import { useRole } from '../../../hooks/useRole';
import { Permissions } from '../../../constants/roles';
import { useAuth } from '../../../hooks/useAuth';
import NotificationService from '../../../services/notificationService';
import { colors, typography, radius, shadows } from '../../../constants/tokens';
import StoreSelector from '../../../components/ui/StoreSelector';
import StorlerLogo from '../../../components/ui/StorlerLogo';

function PurpleTabsHeader({ unreadCount, onBellPress }) {
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, Platform.OS === 'android' ? 12 : 10);

  return (
    <View style={[styles.purpleHeaderRoot, { paddingTop: topPad }]}>
      <View style={styles.purpleHeaderRow}>
        <View style={styles.headerBrand}>
          <StorlerLogo variant="icon" size={32} showWordmark={false} theme="dark" />
        </View>

        <View style={styles.headerCenter}>
          <StoreSelector onPurple />
        </View>

        <HeaderNotificationBell unreadCount={unreadCount} onPress={onBellPress} />
      </View>
    </View>
  );
}

function HeaderNotificationBell({ unreadCount, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      style={styles.bellButton}
      accessibilityLabel={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
    >
      <Bell size={20} color="#FFFFFF" />
      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

function TabButton({ route, descriptor, isFocused, onPress, onLongPress }) {
  const { options } = descriptor;
  const label = options.title ?? route.name;
  const isScan = route.name === 'scan';
  const scaleAnim = useRef(new Animated.Value(isFocused ? 1 : 0.94)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: isFocused ? 1 : 0.94,
      useNativeDriver: true,
      speed: 24,
      bounciness: 6,
    }).start();
  }, [isFocused, scaleAnim]);

  const iconColor = isScan
    ? isFocused
      ? '#FFFFFF'
      : colors.primary
    : isFocused
      ? colors.primary
      : colors.gray[400];

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={options.tabBarAccessibilityLabel || label}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.75}
      style={styles.tabItem}
    >
      <Animated.View
        style={[
          styles.iconPill,
          isFocused && !isScan && styles.iconPillActive,
          isScan && styles.scanPill,
          isScan && isFocused && styles.scanPillActive,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        {options.tabBarIcon?.({
          focused: isFocused,
          color: iconColor,
          size: isScan ? 20 : 20,
        })}
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[
          styles.tabLabel,
          isFocused ? styles.tabLabelActive : styles.tabLabelInactive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function ModernTabBar({ state, descriptors, navigation, allowedTabs }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'ios' ? 14 : 10);

  // Best practice: strictly hide unauthorized bottom tabs using explicit allowedTabs set
  // (do not rely solely on descriptors.options.href which Expo Router may strip).
  const visibleRoutes = (state?.routes || []).filter((route) => {
    if (allowedTabs && !allowedTabs.has(route.name)) return false;
    const opts = descriptors?.[route.key]?.options;
    return opts?.href !== null;
  });

  return (
    <View style={[styles.tabBarOuter, { paddingBottom: bottomPad }]}>
      <View style={styles.tabBarInner}>
        {visibleRoutes.map((route) => {
          const descriptor = descriptors?.[route.key] || { options: {} };
          const routeIndex = state.routes.findIndex((r) => r.key === route.key);
          const isFocused = state.index === routeIndex;
          const nav = navigation || descriptor.navigation;

          const onPress = () => {
            Haptics.selectionAsync().catch(() => {});
            const event = nav?.emit?.({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event?.defaultPrevented) {
              if (typeof nav?.navigate === 'function') {
                nav.navigate(route.name, route.params);
              } else {
                const targetHref =
                  typeof descriptor.options?.href === 'string'
                    ? descriptor.options.href
                    : route.name === 'index'
                      ? '/(app)/(tabs)'
                      : `/(app)/(tabs)/${route.name}`;
                router.navigate(targetHref);
              }
            }
          };

          const onLongPress = () => {
            nav?.emit?.({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabButton
              key={route.key}
              route={route}
              descriptor={descriptor}
              isFocused={isFocused}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const router = useRouter();
  const { storeVersion } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const {
    can,
    canAny,
  } = useRole();

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await NotificationService.getUnreadCount();
      setUnreadCount(Number(res?.count ?? res ?? 0) || 0);
    } catch {
      // Keep previous count on transient network errors
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount, storeVersion]);

  useFocusEffect(
    useCallback(() => {
      fetchUnreadCount();
    }, [fetchUnreadCount]),
  );

  // Permission-driven bottom tab visibility (strictly hide unauthorized tabs)
  const canAccessSales = can(Permissions.TRANSACTION_CREATE);
  const canAccessFinance = canAny([Permissions.PAYMENT_PROCESS, Permissions.PAYMENT_REFUND]);
  const canAccessWarehouse = canAny([Permissions.INVENTORY_RELEASE, Permissions.INVENTORY_ADJUST]);
  const canAccessScan = canAccessSales || canAccessFinance || canAccessWarehouse;

  const allowedTabs = new Set(['index', 'profile']);
  if (canAccessScan) allowedTabs.add('scan');
  if (canAccessSales) allowedTabs.add('sales');
  if (canAccessFinance) allowedTabs.add('finance');
  if (canAccessWarehouse) allowedTabs.add('warehouse');

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#5B4FE9" />
      <Tabs
        tabBar={(props) => <ModernTabBar {...props} allowedTabs={allowedTabs} />}
        screenOptions={{
          headerShown: true,
          header: () => (
            <PurpleTabsHeader
              unreadCount={unreadCount}
              onBellPress={() => router.push('/(app)/(stacks)/notifications')}
            />
          ),
        }}
      >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
          href: '/',
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: 'Scan',
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Scan color={color} size={size} />,
          href: canAccessScan ? '/scan' : null,
        }}
      />
      <Tabs.Screen
        name="sales"
        options={{
          title: 'Sales',
          tabBarIcon: ({ color, size }) => <ShoppingCart color={color} size={size} />,
          href: canAccessSales ? '/sales' : null,
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Finance',
          tabBarIcon: ({ color, size }) => <CreditCard color={color} size={size} />,
          href: canAccessFinance ? '/finance' : null,
        }}
      />
      <Tabs.Screen
        name="warehouse"
        options={{
          title: 'Warehouse',
          tabBarIcon: ({ color, size }) => <Package color={color} size={size} />,
          href: canAccessWarehouse ? '/warehouse' : null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
          href: '/profile',
        }}
      />
    </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  purpleHeaderRoot: {
    backgroundColor: '#5B4FE9',
    paddingBottom: 8,
  },
  purpleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 40,
  },
  headerBrand: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  bellButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },

  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    paddingHorizontal: 3,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#5B4FE9',
    zIndex: 1,
  },

badgeText: {
  color: '#FFFFFF',
  fontSize: 9,
  fontWeight: '700',
  lineHeight: 11,
  textAlign: 'center',
},
  tabBarOuter: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: 8,
    paddingHorizontal: 6,
    ...shadows.md,
  },
  tabBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  iconPill: {
    width: 44,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  iconPillActive: {
    backgroundColor: colors.primarySoft,
  },
  scanPill: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary + '30',
  },
  scanPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabLabel: {
    fontSize: 11,
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: typography.weight.bold,
  },
  tabLabelInactive: {
    color: colors.gray[500],
    fontWeight: typography.weight.medium,
  },
});
