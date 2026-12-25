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
  ChevronRight,
  RefreshCw,
} from 'lucide-react-native';
import { useAuth } from '../../../hooks/useAuth';
import { useRole } from '../../../hooks/useRole';
import { useBusiness } from '../../../hooks/useBusiness';
import { useSubscription } from '../../../hooks/useSubscription';
import { PlanRequiredBanner } from '../../../components/subscription';
import { getUserFriendlyErrorMessage } from '../../../utils/errorNormalizer';
import { useCurrency } from '../../../hooks/useCurrency';
import StoreService from '../../../services/storeService';
import InventoryService from '../../../services/inventoryService';
import TransactionService from '../../../services/transactionService';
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
    canAny,
  } = useRole();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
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

  const canViewRevenueKpis = canAny([
    Permissions.REPORT_SALES_READ,
    Permissions.REPORT_FINANCIAL_READ,
    Permissions.REPORT_BUSINESS_READ,
    Permissions.PAYMENT_PROCESS,
  ]);
  const canViewTransactions = canAny([
    Permissions.TRANSACTION_READ_OWN,
    Permissions.TRANSACTION_READ_ALL,
  ]);
  const canViewInventory = can(Permissions.INVENTORY_READ);
  const canManageSubscription = isSuperAdmin || isAdmin;

  const loadDashboard = useCallback(async () => {
    setError(null);
    try {
      const storeId = currentStore?._id || user?.storeId?._id || user?.storeId;
      const [storeStatsRes, lowStockRes, txRes] = await Promise.allSettled([
        storeId && (canViewRevenueKpis || canViewTransactions)
          ? StoreService.getStoreStats(storeId)
          : Promise.resolve(null),
        storeId && canViewInventory
          ? InventoryService.getLowStockItems(storeId)
          : Promise.resolve([]),
        canViewTransactions
          ? TransactionService.getTransactions({ limit: 5, ...(storeId ? { storeId } : {}) })
          : Promise.resolve({ transactions: [] }),
      ]);

      const sys = storeStatsRes.status === 'fulfilled' && storeStatsRes.value ? storeStatsRes.value : {};
      const lowStockList = lowStockRes.status === 'fulfilled' && Array.isArray(lowStockRes.value) ? lowStockRes.value : [];
      const txList = txRes.status === 'fulfilled' ? txRes.value?.transactions || [] : [];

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
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err, 'Unable to load dashboard right now. Pull down to retry.'));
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
  if (can(Permissions.PRODUCT_READ)) {
    quickActions.push({
      title: 'Products',
      icon: Package,
      color: colors.success,
      bg: colors.successSoft,
      onPress: () => router.push('/(app)/(stacks)/products'),
    });
  }
  if (canViewTransactions) {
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
  if (canAny([Permissions.EXPENSE_READ, Permissions.EXPENSE_MANAGE])) {
    quickActions.push({
      title: 'Expenses',
      icon: Wallet,
      color: colors.errorDark,
      bg: colors.errorSoft,
      onPress: () => router.push('/(app)/(stacks)/expenses'),
    });
  }
  if (
    canAny([
      Permissions.REPORT_SALES_READ,
      Permissions.REPORT_FINANCIAL_READ,
      Permissions.REPORT_INVENTORY_READ,
      Permissions.REPORT_PAYMENT_READ,
      Permissions.REPORT_OPERATIONS_READ,
      Permissions.REPORT_BUSINESS_READ,
    ])
  ) {
    quickActions.push({
      title: 'Reports',
      icon: BarChart3,
      color: '#0EA5E9',
      bg: '#E0F2FE',
      onPress: () => router.push('/(app)/(stacks)/reports'),
    });
  }
  if (canAny([Permissions.USER_CREATE, Permissions.USER_UPDATE])) {
    quickActions.push({
      title: 'Staff',
      icon: Users,
      color: '#9333EA',
      bg: '#F3E8FF',
      onPress: () => router.push('/(admin)/staff'),
    });
  }
  if (canAny([Permissions.STORE_MANAGE, Permissions.STORE_VIEW_ALL])) {
    quickActions.push({
      title: 'Stores',
      icon: Store,
      color: '#059669',
      bg: '#D1FAE5',
      onPress: () => router.push('/(admin)/stores'),
    });
  }
  if (isSuperAdmin || isAdmin) {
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
      {/* Curved Purple Hero Banner (matching mockup) */}
      <View style={styles.heroBanner}>
        <View style={styles.heroOrbTop} pointerEvents="none" />
        <View style={styles.heroOrbBottom} pointerEvents="none" />

        <View style={styles.heroTopRow}>
          <View style={{ flex: 1, paddingRight: spacing[2] }}>
            <Text style={styles.greeting} numberOfLines={1}>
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
                  <Store size={11} color="#FFFFFF" />
                  <Text style={styles.storePillText} numberOfLines={1}>
                    {currentStore.name}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <TouchableOpacity
            style={styles.heroRefreshBtn}
            onPress={onRefresh}
            activeOpacity={0.75}
            accessibilityLabel="Refresh dashboard"
          >
            <RefreshCw size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Floating Overlapping Business / Active Store Card */}
      <TouchableOpacity
        style={styles.floatingStoreCard}
        onPress={() => router.push('/(app)/(tabs)/profile')}
        activeOpacity={0.85}
      >
        <View style={styles.floatingStoreIcon}>
          <Store size={21} color="#5B4FE9" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.floatingStoreTitle} numberOfLines={1}>
            {activeBusiness?.name || 'Your Business'}
          </Text>
          <Text style={styles.floatingStoreSub} numberOfLines={1}>
            {currentStore?.name || 'Select active store'}
            {plan?.code ? ` · ${plan.code} Plan` : ''}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.gray[400]} />
      </TouchableOpacity>

      <View style={styles.bodyPad}>
      <PlanRequiredBanner style={{ marginTop: spacing[1] }} />

      {/* Upgrade Banner for Free Plan — Owner/Admin only */}
      {canManageSubscription && plan?.code === 'FREE' && (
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

      {/* KPI Grid — role-filtered so unauthorized metrics are completely hidden */}
      {(canViewRevenueKpis || canViewTransactions || canViewInventory) && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Business Snapshot</Text>
          </View>
          {loading && !refreshing ? (
            <View style={styles.grid}>
              <SkeletonCard rows={1} style={styles.kpiSkeleton} />
              <SkeletonCard rows={1} style={styles.kpiSkeleton} />
            </View>
          ) : (
            <View style={styles.grid}>
              {canViewRevenueKpis && (
                <KpiCard
                  label="Today's Sales"
                  value={format(stats.todaySales)}
                  accent="#5B4FE9"
                  icon={<DollarSign size={19} color="#5B4FE9" />}
                  iconBg="#EEF2FF"
                />
              )}
              {canViewTransactions && (
                <KpiCard
                  label="Transactions"
                  value={stats.totalTransactions.toLocaleString()}
                  accent="#10B981"
                  icon={<ShoppingBag size={19} color="#059669" />}
                  iconBg="#ECFDF5"
                />
              )}
              {canViewRevenueKpis && (
                <KpiCard
                  label="Month Revenue"
                  value={format(stats.monthRevenue)}
                  accent="#0EA5E9"
                  icon={<TrendingUp size={19} color="#0284C7" />}
                  iconBg="#E0F2FE"
                />
              )}
              {canViewInventory && (
                <KpiCard
                  label="Low Stock"
                  value={stats.lowStockItems.toLocaleString()}
                  subtitle={stats.pendingTasks > 0 ? `${stats.pendingTasks} pending` : 'Items to restock'}
                  accent="#F59E0B"
                  icon={<AlertTriangle size={19} color="#D97706" />}
                  iconBg="#FEF3C7"
                />
              )}
            </View>
          )}
        </>
      )}

      {/* Quick Actions */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <Text style={styles.sectionHint}>{quickActions.length} shortcuts</Text>
      </View>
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
                <IconComp size={22} color={action.color} />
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
                router.push(`/(app)/(stacks)/transactions/${tx._id}`)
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

      {/* Plan Usage — Owner/Admin only */}
      {canManageSubscription && plan && (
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
      </View>
    </ScrollView>
  );
}

function KpiCard({ label, value, subtitle, icon, iconBg, accent = '#5B4FE9' }) {
  return (
    <View style={[styles.kpiCard, shadows.sm]}>
      <View style={styles.kpiTopRow}>
        <View style={[styles.kpiIcon, { backgroundColor: iconBg }]}>{icon}</View>
        <View style={[styles.kpiAccentDot, { backgroundColor: accent }]} />
      </View>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {subtitle ? <Text style={styles.kpiSub} numberOfLines={1}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F5F6FB' },
  content: { paddingBottom: spacing[10] },
  bodyPad: { paddingHorizontal: 14, paddingTop: spacing[3] },
  heroBanner: {
    backgroundColor: '#5B4FE9',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: spacing[2],
    paddingBottom: 46,
    overflow: 'hidden',
    position: 'relative',
  },
  heroOrbTop: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroOrbBottom: {
    position: 'absolute',
    bottom: -45,
    left: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroRefreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingStoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 14,
    marginTop: -28,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8ECF4',
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.09,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  floatingStoreIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingStoreTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  floatingStoreSub: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  greeting: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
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
    color: 'rgba(255,255,255,0.85)',
    fontWeight: typography.weight.medium,
  },
  storePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing[2],
    paddingVertical: 3,
    borderRadius: radius.full,
    gap: 4,
  },
  storePillText: {
    fontSize: typography.size.xs,
    color: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: '#E8ECF4',
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  kpiIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiAccentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.75,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
    letterSpacing: -0.3,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  kpiSub: {
    fontSize: 11,
    color: '#B45309',
    fontWeight: '600',
    marginTop: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: spacing[2],
  },
  sectionHint: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: spacing[2],
  },
  viewAll: {
    fontSize: typography.size.sm,
    color: '#5B4FE9',
    fontWeight: '700',
    marginBottom: spacing[2],
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: spacing[5],
  },
  actionTile: {
    width: '31.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#E8ECF4',
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  actionIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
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
