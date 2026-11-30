import React from 'react';
import { Tabs, useRouter } from 'expo-router';
import { TouchableOpacity, Platform } from 'react-native';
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
import { colors, typography } from '../../../constants/tokens';
import StoreSelector from '../../../components/ui/StoreSelector';

export default function TabsLayout() {
  const router = useRouter();
  const {
    isSuperAdmin,
    isAdmin,
    isSalesRole,
    isFinanceRole,
    isWarehouseRole,
  } = useRole();

  const canAccessSales = isSalesRole || isAdmin || isSuperAdmin;
  const canAccessFinance = isFinanceRole || isAdmin || isSuperAdmin;
  const canAccessWarehouse = isWarehouseRole || isAdmin || isSuperAdmin;

  return (
    <Tabs
      screenOptions={{
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 84 : 68,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.gray[400],
        headerShown: true,
        headerTitle: () => <StoreSelector />,
        headerStyle: {
          backgroundColor: colors.white,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleAlign: 'center',
        headerRight: () => (
          <TouchableOpacity
            onPress={() => router.push('/(app)/(stacks)/notifications')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{ marginRight: 16, padding: 6 }}
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={colors.gray[700]} />
          </TouchableOpacity>
        ),
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: typography.size.xs,
          fontWeight: typography.weight.semibold,
        },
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
          tabBarIcon: ({ color, size }) => <Scan color={color} size={size} />,
          href: '/scan',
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
  );
}
