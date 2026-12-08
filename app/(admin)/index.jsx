import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Users,
  Store,
  Package,
  ShoppingBag,
  AlertCircle,
  FileText,
  Settings,
  LogOut,
  ChevronRight,
} from 'lucide-react-native';
import { useAuth } from '../../hooks/useAuth';
import { useCurrency } from '../../hooks/useCurrency';
import AdminService from '../../services/adminService';
import StoreService from '../../services/storeService';
import UserService from '../../services/userService';
import {
  colors,
  spacing,
  typography,
  radius,
  shadows,
} from '../../constants/tokens';
import Screen from '../../components/ui/Screen';
import ScreenHeader from '../../components/ui/ScreenHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import SkeletonCard from '../../components/ui/Skeleton';

export default function AdminDashboard() {
  const { logout } = useAuth();
  const { format } = useCurrency();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    users: 0,
    stores: 0,
    products: 0,
    transactions: { total: 0, completed: 0, pending: 0 },
    revenue: { today: 0, thisMonth: 0, allTime: 0 },
    inventory: { totalItems: 0, lowStockCount: 0, outOfStockCount: 0 },
  });
  const [recentStores, setRecentStores] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);

  const fetchDashboardData = useCallback(async () => {
    try {
      setError(null);
      const [systemStats, stores, users] = await Promise.all([
        AdminService.getSystemStats(),
        StoreService.getStores({ limit: 5 }),
        UserService.getUsers({ limit: 5 }),
      ]);

      setStats(systemStats);
      setRecentStores(stores.stores || []);
      setRecentUsers(users.users || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load admin overview');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
  };

  const StatCard = ({ title, value, icon: Icon, color, subtitle }) => (
    <Card style={[styles.statCard, shadows.sm]}>
      <View style={styles.statCardContent}>
        <View style={{ flex: 1 }}>
          <Text style={styles.statCardTitle}>{title}</Text>
          <Text style={styles.statCardValue}>
            {typeof value === 'number' && value > 999
              ? `${(value / 1000).toFixed(1)}K`
              : value}
          </Text>
          {subtitle ? <Text style={styles.statCardSubtitle}>{subtitle}</Text> : null}
        </View>
        <View style={[styles.statCardIcon, { backgroundColor: color }]}>
          <Icon size={20} color={colors.white} />
        </View>
      </View>
    </Card>
  );

  const AdminCard = ({ title, icon: Icon, description, onPress, color }) => (
    <TouchableOpacity
      style={[styles.adminCard, shadows.sm]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={[styles.adminCardIcon, { backgroundColor: color + '15' }]}>
        <Icon size={24} color={color} />
      </View>
      <View style={styles.adminCardContent}>
        <Text style={styles.adminCardTitle}>{title}</Text>
        <Text style={styles.adminCardDescription}>{description}</Text>
      </View>
      <ChevronRight size={18} color={colors.gray[400]} />
    </TouchableOpacity>
  );

  return (
    <Screen
      scroll={false}
      header={
        <ScreenHeader
          title="Admin Dashboard"
          subtitle="System overview and management"
          rightAction={
            <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
              <LogOut size={18} color={colors.error} />
            </TouchableOpacity>
          }
        />
      }
    >
      {loading && !refreshing ? (
        <View style={styles.scrollContent}>
          {[1, 2, 3, 4].map((k) => (
            <SkeletonCard key={k} style={{ marginBottom: spacing[3] }} />
          ))}
        </View>
      ) : error ? (
        <EmptyState
          icon={<AlertCircle size={40} color={colors.error} />}
          title="Couldn't load dashboard"
          description={error}
          action={<Button variant="primary" title="Retry" onPress={fetchDashboardData} />}
        />
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <View style={styles.statsGrid}>
            <View style={styles.statsRow}>
              <StatCard title="Users" value={stats.users} icon={Users} color="#3B82F6" />
              <StatCard title="Stores" value={stats.stores} icon={Store} color={colors.primary} />
            </View>
            <View style={styles.statsRow}>
              <StatCard title="Products" value={stats.products} icon={Package} color={colors.success} />
              <StatCard
                title="Transactions"
                value={stats.transactions?.total || 0}
                icon={ShoppingBag}
                color={colors.warning}
                subtitle={`${stats.transactions?.completed || 0} completed`}
              />
            </View>
          </View>

          <Card style={[styles.sectionCard, shadows.sm]}>
            <Text style={styles.cardHeading}>Revenue Overview</Text>
            <View style={styles.threeColGrid}>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Today</Text>
                <Text style={[styles.gridValue, { color: colors.primary }]}>
                  {format(stats.revenue?.today ?? 0)}
                </Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>This Month</Text>
                <Text style={[styles.gridValue, { color: colors.success }]}>
                  {format(stats.revenue?.thisMonth ?? 0)}
                </Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>All Time</Text>
                <Text style={[styles.gridValue, { color: colors.gray[900] }]}>
                  {format(stats.revenue?.allTime ?? 0)}
                </Text>
              </View>
            </View>
          </Card>

          <Card style={[styles.sectionCard, shadows.sm]}>
            <Text style={styles.cardHeading}>Inventory Status</Text>
            <View style={styles.threeColGrid}>
              <View style={styles.gridItem}>
                <Package size={18} color={colors.primary} />
                <Text style={styles.gridValue}>{stats.inventory?.totalItems || 0}</Text>
                <Text style={styles.gridLabel}>Total Items</Text>
              </View>
              <View style={styles.gridItem}>
                <AlertCircle size={18} color={colors.warning} />
                <Text style={[styles.gridValue, { color: colors.warning }]}>
                  {stats.inventory?.lowStockCount || 0}
                </Text>
                <Text style={styles.gridLabel}>Low Stock</Text>
              </View>
              <View style={styles.gridItem}>
                <AlertCircle size={18} color={colors.error} />
                <Text style={[styles.gridValue, { color: colors.error }]}>
                  {stats.inventory?.outOfStockCount || 0}
                </Text>
                <Text style={styles.gridLabel}>Out of Stock</Text>
              </View>
            </View>
          </Card>

          <Text style={styles.sectionTitle}>Management</Text>

          <AdminCard
            title="Product Management"
            icon={Package}
            description="Manage products, inventory, and stock levels"
            color={colors.success}
            onPress={() => router.push('/(app)/(stacks)/products')}
          />
          <AdminCard
            title="Staff Management"
            icon={Users}
            description="Manage staff accounts and permissions"
            color="#3B82F6"
            onPress={() => router.push('/(admin)/staff')}
          />
          <AdminCard
            title="Store Management"
            icon={Store}
            description="Manage stores and branches"
            color={colors.primary}
            onPress={() => router.push('/(admin)/stores')}
          />
          <AdminCard
            title="Audit Logs"
            icon={FileText}
            description="View system activity logs"
            color={colors.warning}
            onPress={() => router.push('/(admin)/audit-logs')}
          />
          <AdminCard
            title="System Settings"
            icon={Settings}
            description="Configure system settings"
            color={colors.gray[600]}
            onPress={() => router.push('/(admin)/settings')}
          />

          <Text style={styles.sectionTitle}>Recent Activity</Text>

          <Card style={[styles.sectionCard, shadows.sm]}>
            <Text style={styles.recentSubtitle}>Recent Users</Text>
            {recentUsers.length === 0 ? (
              <Text style={styles.recentEmpty}>No users found</Text>
            ) : (
              recentUsers.map((u) => (
                <View key={u._id} style={styles.recentItem}>
                  <View style={styles.recentAvatar}>
                    <Text style={styles.recentAvatarText}>
                      {u.firstName?.[0]}
                      {u.lastName?.[0]}
                    </Text>
                  </View>
                  <View style={styles.recentItemInfo}>
                    <Text style={styles.recentItemName}>
                      {u.firstName} {u.lastName}
                    </Text>
                    <Text style={styles.recentItemDetail}>
                      {u.email} • {u.role?.replace('_', ' ')}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </Card>

          <Card style={[styles.sectionCard, shadows.sm]}>
            <Text style={styles.recentSubtitle}>Recent Stores</Text>
            {recentStores.length === 0 ? (
              <Text style={styles.recentEmpty}>No stores found</Text>
            ) : (
              recentStores.map((s) => (
                <View key={s._id} style={styles.recentItem}>
                  <View style={styles.recentStoreIcon}>
                    <Store size={16} color={colors.primary} />
                  </View>
                  <View style={styles.recentItemInfo}>
                    <Text style={styles.recentItemName}>{s.name}</Text>
                    <Text style={styles.recentItemDetail}>
                      Code: {s.code} • {s.isActive ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </Card>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              System running smoothly • {new Date().toLocaleDateString()}
            </Text>
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[10],
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.errorSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsGrid: {
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  statCard: {
    flex: 1,
    padding: spacing[4],
  },
  statCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  statCardTitle: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    fontWeight: typography.weight.medium,
  },
  statCardValue: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: 2,
  },
  statCardSubtitle: {
    fontSize: 11,
    color: colors.gray[400],
    marginTop: 2,
  },
  statCardIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: {
    padding: spacing[4],
    marginBottom: spacing[4],
  },
  cardHeading: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[3],
  },
  threeColGrid: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  gridItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  gridLabel: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
  },
  gridValue: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.gray[800],
    marginBottom: spacing[3],
    marginTop: spacing[1],
  },
  adminCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    padding: spacing[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing[3],
    gap: spacing[3],
  },
  adminCardIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminCardContent: {
    flex: 1,
  },
  adminCardTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  adminCardDescription: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  recentSubtitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    marginBottom: spacing[3],
  },
  recentEmpty: {
    fontSize: typography.size.sm,
    color: colors.gray[400],
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[2],
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  recentAvatar: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentAvatarText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  recentStoreIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentItemInfo: {
    flex: 1,
  },
  recentItemName: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  recentItemDetail: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 1,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: spacing[4],
  },
  footerText: {
    fontSize: typography.size.xs,
    color: colors.gray[400],
  },
});
