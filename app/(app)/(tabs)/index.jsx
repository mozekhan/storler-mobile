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
  ShoppingBag,
  CreditCard,
  Package,
  TrendingUp,
  Users,
  DollarSign,
  AlertTriangle,
  Store,
  Boxes,
  BarChart3,
  ReceiptText,
  Shield,
  ArrowRight,
  Wallet,
  Bell,
  ChevronRight,
} from 'lucide-react-native';
import { useAuth } from '../../../hooks/useAuth';
import { useRole } from '../../../hooks/useRole';
import { useBusiness } from '../../../hooks/useBusiness';
import { useSubscription } from '../../../hooks/useSubscription';
import { useCurrency } from '../../../hooks/useCurrency';
import StoreService from '../../../services/storeService';
import InventoryService from '../../../services/inventoryService';
import TransactionService from '../../../services/transactionService';
import NotificationService from '../../../services/notificationService';
import { Permissions } from '../../../constants/roles';
import { colors, spacing, typography, radius, shadows } from '../../../constants/tokens';
import { formatDate } from '../../../utils/formatters';
import Card from '../../../components/ui/Card';
import StatusBadge from '../../../components/ui/StatusBadge';
import { SkeletonCard } from '../../../components/ui/Skeleton';

export default function HomeScreen() {
  const router = useRouter();
  const { user, currentStore, storeVersion } = useAuth();
  const { activeBusiness } = useBusiness();
  const { plan, usage } = useSubscription();
  const { format } = useCurrency();
  const {
    isSuperAdmin,
    isAdmin,
    isSalesRole,
    isFinanceRole,
    isWarehouseRole,
    can,
  } = useRole();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [stats, setStats] = useState({
    todaySales: 0,
    totalTransactions: 0,
    pendingTasks: 0,
    monthRevenue: 0,
    lowStockItems: 0,
    users: 0,
    products: 0,
  });

  const loadDashboard = useCallback(async () => {
    setError(null);
    try {
      const storeId = currentStore?._id || user?.storeId?._id || user?.storeId;
      const [storeStatsRes, lowStockRes, txRes, unreadRes] = await Promise.allSettled([
        storeId ? StoreService.getStoreStats(storeId) : Promise.resolve(null),
        storeId ? InventoryService.getLowStockItems(storeId) : Promise.resolve([]),
        TransactionService.getTransactions({ limit: 5, ...(storeId ? { storeId } : {}) }),
        NotificationService.getUnreadCount(),
      ]);

      const sys = storeStatsRes.status === 'fulfilled' && storeStatsRes.value ? storeStatsRes.value : {};
      const lowStockList = lowStockRes.status === 'fulfilled' && Array.isArray(lowStockRes.value) ? lowStockRes.value : [];
      const txList = txRes.status === 'fulfilled' ? txRes.value?.transactions || [] : [];
      const unread = unreadRes.status === 'fulfilled' ? unreadRes.value?.count || 0 : 0;

      const { transactions = {}, revenue = {}, inventory = {} } = sys;
      setStats({
        todaySales: revenue.today || 0,
        totalTransactions: transactions.total || 0,
        pendingTasks: transactions.pending || 0,
        monthRevenue: revenue.thisMonth || 0,
        lowStockItems: inventory.lowStockCount ?? lowStockList.length ?? 0,
        users: sys.users || 0,
        products: sys.products || 0,
      });
      setRecentTransactions(txList);
      setUnreadCount(unread);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentStore?._id, user?.storeId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, storeVersion]);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const quickActions = [];
  if (isSalesRole || isWarehouseRole || isAdmin || isSuperAdmin) {
    quickActions.push({
      title: 'Products',
      icon: Package,
      color: colors.success,
      bg: colors.successSoft,
      onPress: () => router.push('/(app)/(stacks)/products'),
    });
  }
  if (isSalesRole || isFinanceRole || isWarehouseRole || isAdmin || isSuperAdmin) {
    quickActions.push({
      title: 'Transactions',
      icon: CreditCard,
      color: colors.primary,
      bg: colors.primarySoft,
      badge: stats.pendingTasks > 0 ? stats.pendingTasks : null,
      onPress: () => router.push('/(app)/(stacks)/transactions'),
    });
    quickActions.push({
      title: 'Receipts',
      icon: ReceiptText,
      color: colors.warningDark,
      bg: colors.warningSoft,
      onPress: () => router.push('/(app)/(stacks)/receipts'),
    });
  }
  if (isAdmin || isSuperAdmin || can(Permissions.INVENTORY_READ)) {
    quickActions.push({
      title: 'Inventory',
      icon: Boxes,
      color: colors.info,
      bg: colors.infoSoft,
      badge: stats.lowStockItems > 0 ? stats.lowStockItems : null,
      onPress: () => router.push('/(app)/(stacks)/inventory'),
    });
  }
  if (isFinanceRole || isAdmin || isSuperAdmin || can(Permissions.PAYMENT_PROCESS)) {
    quickActions.push({
      title: 'Expenses',
      icon: Wallet,
      color: colors.errorDark,
      bg: colors.errorSoft,
      onPress: () => router.push('/(app)/(stacks)/expenses'),
    });
  }
  if (isSalesRole || isFinanceRole || isWarehouseRole || isAdmin || isSuperAdmin) {
    quickActions.push({
      title: 'Reports',
      icon: BarChart3,
      color: '#0EA5E9',
      bg: '#E0F2FE',
      onPress: () => router.push('/(app)/(stacks)/reports'),
    });
  }
  if (isSuperAdmin) {
    quickActions.push({
      title: 'Staff',
      icon: Users,
      color: '#9333EA',
      bg: '#F3E8FF',
      onPress: () => router.push('/(admin)/staff'),
    });
    quickActions.push({
      title: 'Stores',
      icon: Store,
      color: '#059669',
      bg: '#D1FAE5',
      onPress: () => router.push('/(admin)/stores'),
    });
    quickActions.push({
      title: 'Admin',
      icon: Shield,
      color: colors.error,
      bg: colors.errorSoft,
      onPress: () => router.push('/(admin)'),
    });
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Greeting */}
      <View style={styles.heroRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>
            {greeting()}, {user?.firstName || 'there'}
          </Text>
          <View style={styles.metaRow}>
            {activeBusiness?.name && (
              <Text style={styles.businessName} numberOfLines={1}>
                {activeBusiness.name}
              </Text>
            )}
            {currentStore?.name && (
              <View style={styles.storePill}>
                <Store size={12} color={colors.primary} />
                <Text style={styles.storePillText} numberOfLines={1}>
                  {currentStore.name}
                </Text>
              </View>
            )}
          </View>
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            style={styles.alertPill}
            onPress={() => router.push('/(app)/(stacks)/notifications')}
          >
            <Bell size={14} color={colors.primary} />
            <Text style={styles.alertPillText}>{unreadCount}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Upgrade Banner for Free Plan */}
      {plan?.code === 'FREE' && (
        <TouchableOpacity
          style={styles.upgradeBanner}
          onPress={() => router.push('/(app)/(stacks)/subscription/plans')}
          activeOpacity={0.85}
        >
          <View style={styles.upgradeIcon}>
            <TrendingUp size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.upgradeTitle}>Upgrade to Pro</Text>
            <Text style={styles.upgradeSubtitle}>
              Unlock multi-store, custom fields, and advanced analytics
            </Text>
          </View>
          <ArrowRight size={18} color={colors.primary} />
        </TouchableOpacity>
      )}

      {error && (
        <Card style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </Card>
      )}

      {/* KPI Grid */}
      {loading && !refreshing ? (
        <View style={styles.grid}>
          <SkeletonCard rows={1} style={styles.kpiSkeleton} />
          <SkeletonCard rows={1} style={styles.kpiSkeleton} />
          <SkeletonCard rows={1} style={styles.kpiSkeleton} />
          <SkeletonCard rows={1} style={styles.kpiSkeleton} />
        </View>
      ) : (
        <View style={styles.grid}>
          <KpiCard
            label="Today's Sales"
            value={format(stats.todaySales)}
            icon={<DollarSign size={18} color={colors.primary} />}
            iconBg={colors.primarySoft}
          />
          <KpiCard
            label="Transactions"
            value={stats.totalTransactions.toLocaleString()}
            icon={<ShoppingBag size={18} color={colors.success} />}
            iconBg={colors.successSoft}
          />
          <KpiCard
            label="Month Revenue"
            value={format(stats.monthRevenue)}
            icon={<TrendingUp size={18} color={colors.info} />}
            iconBg={colors.infoSoft}
          />
          <KpiCard
            label="Low Stock"
            value={stats.lowStockItems.toLocaleString()}
            subtitle={stats.pendingTasks > 0 ? `${stats.pendingTasks} pending` : null}
            icon={<AlertTriangle size={18} color={colors.warningDark} />}
            iconBg={colors.warningSoft}
          />
        </View>
      )}

      {/* Quick Actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        {quickActions.map((action) => {
          const IconComp = action.icon;
          return (
            <TouchableOpacity
              key={action.title}
              style={styles.actionTile}
              onPress={action.onPress}
              activeOpacity={0.75}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: action.bg }]}>
                <IconComp size={20} color={action.color} />
              </View>
              <Text style={styles.actionLabel} numberOfLines={1}>
                {action.title}
              </Text>
              {action.badge != null && (
                <View style={styles.actionBadge}>
                  <Text style={styles.actionBadgeText}>{action.badge}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Recent Transactions */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        <TouchableOpacity onPress={() => router.push('/(app)/(stacks)/transactions')}>
          <Text style={styles.viewAll}>View all</Text>
        </TouchableOpacity>
      </View>

      {recentTransactions.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Text style={styles.emptyText}>No recent transactions for this store.</Text>
        </Card>
      ) : (
        <Card padded={false} style={styles.recentCard}>
          {recentTransactions.map((tx, idx) => (
            <TouchableOpacity
              key={tx._id}
              style={[
                styles.txRow,
                idx === recentTransactions.length - 1 && { borderBottomWidth: 0 },
              ]}
              onPress={() =>
                router.push({
                  pathname: '/(app)/(modals)/transaction-detail',
                  params: { id: tx._id },
                })
              }
              activeOpacity={0.7}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.txNumber}>{tx.transactionNumber}</Text>
                <Text style={styles.txDate}>
                  {formatDate(tx.createdAt)} · {tx.items?.length || 0} items
                </Text>
              </View>
              <View style={styles.txRight}>
                <Text style={styles.txAmount}>{format(tx.totalAmount || 0)}</Text>
                <StatusBadge status={tx.status} size="sm" />
              </View>
              <ChevronRight size={16} color={colors.gray[400]} style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          ))}
        </Card>
      )}

      {/* Plan Usage */}
      {plan && (
        <Card style={styles.usageCard}>
          <View style={styles.usageHeader}>
            <Text style={styles.usageTitle}>Plan Usage</Text>
            <View style={styles.planPill}>
              <Text style={styles.planPillText}>{plan.code}</Text>
            </View>
          </View>
          {['stores', 'products', 'staff'].map((key) => {
            const cur = usage?.[key]?.current ?? usage?.[key] ?? 0;
            const lim = plan.limits?.[key] ?? 0;
            const unlimited = lim === -1;
            const pct = unlimited ? 0 : lim > 0 ? Math.min(100, (cur / lim) * 100) : 0;
            return (
              <View key={key} style={styles.usageRow}>
                <View style={styles.usageLabelRow}>
                  <Text style={styles.usageLabel}>{key}</Text>
                  <Text style={styles.usageValue}>
                    {cur} / {unlimited ? '∞' : lim}
                  </Text>
                </View>
                {!unlimited && (
                  <View style={styles.usageTrack}>
                    <View
                      style={[
                        styles.usageFill,
                        pct >= 100 && { backgroundColor: colors.error },
                        pct >= 80 && pct < 100 && { backgroundColor: colors.warning },
                        { width: `${pct}%` },
                      ]}
                    />
                  </View>
                )}
              </View>
            );
          })}
        </Card>
      )}
    </ScrollView>
  );
}

function KpiCard({ label, value, subtitle, icon, iconBg }) {
  return (
    <View style={[styles.kpiCard, shadows.sm]}>
      <View style={[styles.kpiIcon, { backgroundColor: iconBg }]}>{icon}</View>
      <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.kpiLabel}>{label}</Text>
      {subtitle && <Text style={styles.kpiSub}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  greeting: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[1],
  },
  businessName: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
    fontWeight: typography.weight.medium,
  },
  storePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing[2],
    paddingVertical: 3,
    borderRadius: radius.full,
    gap: 4,
  },
  storePillText: {
    fontSize: typography.size.xs,
    color: colors.primaryDark,
    fontWeight: typography.weight.semibold,
  },
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    gap: 4,
  },
  alertPillText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.primaryDark,
  },
  upgradeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.primary + '30',
  },
  upgradeIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  upgradeTitle: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  upgradeSubtitle: {
    fontSize: typography.size.xs,
    color: colors.gray[600],
    marginTop: 2,
  },
  errorCard: {
    backgroundColor: colors.errorSoft,
    marginBottom: spacing[4],
  },
  errorText: {
    color: colors.errorDark,
    fontSize: typography.size.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing[4],
  },
  kpiSkeleton: {
    width: '48.5%',
    marginBottom: spacing[3],
  },
  kpiCard: {
    width: '48.5%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
  },
  kpiIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[3],
  },
  kpiValue: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  kpiLabel: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  kpiSub: {
    fontSize: typography.size.xs,
    color: colors.warningDark,
    fontWeight: typography.weight.medium,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[3],
  },
  viewAll: {
    fontSize: typography.size.sm,
    color: colors.primary,
    fontWeight: typography.weight.medium,
    marginBottom: spacing[3],
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginBottom: spacing[5],
  },
  actionTile: {
    width: '31.5%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[3],
    alignItems: 'center',
    position: 'relative',
    ...shadows.sm,
  },
  actionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  actionLabel: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.gray[800],
  },
  actionBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: colors.error,
    borderRadius: radius.full,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: typography.weight.bold,
  },
  recentCard: {
    marginBottom: spacing[5],
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  txNumber: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  txDate: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  txAmount: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  emptyCard: {
    marginBottom: spacing[5],
    alignItems: 'center',
  },
  emptyText: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
  },
  usageCard: {
    marginBottom: spacing[4],
  },
  usageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  usageTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  planPill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  planPillText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.primaryDark,
  },
  usageRow: {
    marginBottom: spacing[3],
  },
  usageLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing[1],
  },
  usageLabel: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    textTransform: 'capitalize',
  },
  usageValue: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  usageTrack: {
    height: 6,
    backgroundColor: colors.gray[100],
    borderRadius: 3,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
});
