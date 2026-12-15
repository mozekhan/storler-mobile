import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Download, TrendingUp, TrendingDown, Minus, AlertCircle } from 'lucide-react-native';
import { colors, spacing, typography, radius, shadows } from '../../../../constants/tokens';
import reportService from '../../../../services/reportService';
import { normalizeError, isUpgradeHandled } from '../../../../utils/errorNormalizer';
import { LockedFeatureCard } from '../../../../components/subscription';
import { FriendlyErrorState, PermissionDeniedState } from '../../../../components/ui/ErrorStates';
import useCurrency from '../../../../hooks/useCurrency';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import { SkeletonCard } from '../../../../components/ui/Skeleton';
import EmptyState from '../../../../components/ui/EmptyState';
import Button from '../../../../components/ui/Button';

const PERIODS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'this_quarter', label: 'Quarter' },
  { key: 'this_year', label: 'Year' },
];

const EXPORT_MAP = {
  overview: 'overview',
  'sales/summary': 'sales',
  'financial/profit-loss': 'profit_loss',
  'financial/cash-flow': 'cash_flow',
  'financial/balance-sheet': 'balance_sheet',
  'financial/expenses': 'expenses',
  'inventory/summary': 'inventory',
  'products/performance': 'products',
  'customers/summary': 'customers',
  'employees/performance': 'employees',
  'stores/comparison': 'stores',
  'purchases/summary': 'purchases',
  'payments/summary': 'payments',
  'credit/summary': 'credit',
  'tax/summary': 'tax',
  audit: 'audit',
};

export default function BiDetailScreen() {
  const { endpoint = 'overview', title = 'Business Intelligence' } = useLocalSearchParams();
  const router = useRouter();
  const { format } = useCurrency();
  const [period, setPeriod] = useState('this_month');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorInfo(null);
      try {
        const res = await reportService.getBiModule(String(endpoint), {
          period,
          compare: 'previous',
        });
        setData(res);
      } catch (err) {
        setErrorInfo(normalizeError(err, 'Unable to load this report right now.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [endpoint, period],
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const handleExport = async (fmt) => {
    setExporting(true);
    try {
      const exportType = EXPORT_MAP[String(endpoint)] || 'overview';
      await reportService.exportAndShareBi(exportType, fmt, { period });
    } catch (err) {
      if (!isUpgradeHandled(err)) {
        const norm = normalizeError(err, 'Could not export this report. Please try again.');
        Alert.alert(norm.title, norm.userMessage);
      }
    } finally {
      setExporting(false);
    }
  };

  const listItems = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data.kpis)) return data.kpis.map((k) => ({ _kind: 'kpi', ...k }));
    if (Array.isArray(data.indicators)) return data.indicators.map((i) => ({ _kind: 'health', ...i }));
    const arrays = [
      data.products,
      data.employees,
      data.stores,
      data.suppliers,
      data.byCategory,
      data.byMethod,
      data.topCustomers,
      data.openLedgers,
      data.budgets,
      data.recentReturns,
      data.logs,
      data.forecastSeries,
    ];
    for (const arr of arrays) {
      if (Array.isArray(arr) && arr.length > 0) {
        return arr.map((row, idx) => ({ _kind: 'row', _idx: idx, ...row }));
      }
    }
    return [];
  }, [data]);

  const summaryPairs = useMemo(() => {
    if (!data) return [];
    const target = data.statement
      ? {
          GrossSales: data.statement.revenue?.grossSales,
          NetSales: data.statement.revenue?.netSales,
          COGS: data.statement.directCosts?.costOfGoodsSold,
          GrossProfit: data.statement.grossProfit,
          Expenses: data.statement.operatingExpenses?.totalOperatingExpenses,
          NetProfit: data.statement.netProfit,
        }
      : data.summary || data.kpis;
    if (!target || typeof target !== 'object' || Array.isArray(target)) return [];
    return Object.entries(target)
      .filter(([, v]) => typeof v === 'number' || typeof v === 'string')
      .slice(0, 12);
  }, [data]);

  const formatMetricVal = (key, val) => {
    if (typeof val !== 'number') return String(val ?? '—');
    if (
      /amount|total|revenue|profit|cost|sales|value|payable|receivable|vat|budget|collected|refund|cash|cogs|expense/i.test(
        key,
      ) &&
      !/count|rate|ratio|percent|days|skus|units|products/i.test(key)
    ) {
      return format(val);
    }
    if (/margin|rate|percent/i.test(key)) return `${val.toFixed(1)}%`;
    return val.toLocaleString();
  };

  return (
    <Screen
      scroll={false}
      padded={false}
      header={
        <ScreenHeader
          title={String(title)}
          showBack
          rightAction={
            <TouchableOpacity
              disabled={exporting}
              onPress={() =>
                Alert.alert('Export Report', 'Choose format', [
                  { text: 'PDF', onPress: () => handleExport('PDF') },
                  { text: 'Excel (XLSX)', onPress: () => handleExport('XLSX') },
                  { text: 'CSV', onPress: () => handleExport('CSV') },
                  { text: 'Cancel', style: 'cancel' },
                ])
              }
              style={styles.exportBtn}
            >
              <Download size={18} color={colors.primary} />
            </TouchableOpacity>
          }
        />
      }
    >
      <FlatList
        data={loading || errorInfo ? [] : listItems}
        keyExtractor={(item, idx) => String(item.key || item._id || item.productId || item.storeId || idx)}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} />}
        ListHeaderComponent={
          <View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.periodScroll}
              contentContainerStyle={styles.periodRow}
            >
              {PERIODS.map((p) => {
                const active = period === p.key;
                return (
                  <TouchableOpacity
                    key={p.key}
                    onPress={() => setPeriod(p.key)}
                    style={[styles.periodChip, active && styles.periodChipActive]}
                  >
                    <Text style={[styles.periodText, active && styles.periodTextActive]}>
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {data?.generatedAt && (
              <Text style={styles.updatedAt}>
                Last updated: {new Date(data.generatedAt).toLocaleTimeString()}
              </Text>
            )}

            {data?.status === 'INSUFFICIENT_DATA' && (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>{data.message}</Text>
              </View>
            )}

            {data?.notice && (
              <View style={styles.noticeBox}>
                <Text style={styles.noticeText}>{data.notice}</Text>
              </View>
            )}

            {!loading && !errorInfo && summaryPairs.length > 0 && (
              <View style={styles.summaryGrid}>
                {summaryPairs.map(([k, v]) => (
                  <View key={k} style={styles.summaryCard}>
                    <Text style={styles.summaryLabel} numberOfLines={1}>
                      {k.replace(/([A-Z])/g, ' $1').trim()}
                    </Text>
                    <Text style={styles.summaryValue}>{formatMetricVal(k, v)}</Text>
                  </View>
                ))}
              </View>
            )}

            {loading && (
              <View style={{ gap: spacing[3] }}>
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </View>
            )}

            {!loading && Boolean(errorInfo) && (
              errorInfo.category === 'SUBSCRIPTION' ? (
                <LockedFeatureCard
                  featureKey="advancedReports"
                  title="Advanced Business Reports"
                  description={errorInfo.userMessage}
                  requiredPlan={errorInfo.upgradeMeta?.requiredPlan || 'PRO'}
                />
              ) : errorInfo.category === 'AUTHORIZATION' ? (
                <PermissionDeniedState message={errorInfo.userMessage} />
              ) : (
                <FriendlyErrorState
                  variant={errorInfo.category === 'NETWORK' ? 'network' : 'error'}
                  title={errorInfo.title}
                  message={errorInfo.userMessage}
                  requestId={errorInfo.requestId}
                  onRetry={() => load(false)}
                />
              )
            )}
          </View>
        }
        renderItem={({ item }) => {
          if (item._kind === 'kpi') {
            const TrendIcon =
              item.trend === 'up' ? TrendingUp : item.trend === 'down' ? TrendingDown : Minus;
            const trendColor =
              item.trend === 'up'
                ? colors.success
                : item.trend === 'down'
                  ? colors.error
                  : colors.gray[500];
            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.75}
                onPress={() => {
                  if (item.drillDown) {
                    const target = item.drillDown.includes('sales')
                      ? 'sales/summary'
                      : item.drillDown.includes('financial')
                        ? 'financial/profit-loss'
                        : item.drillDown.includes('inventory')
                          ? 'inventory/summary'
                          : item.drillDown.includes('credit')
                            ? 'credit/summary'
                            : 'products/performance';
                    router.push({
                      pathname: '/reports/bi-detail',
                      params: { endpoint: target, title: item.name },
                    });
                  }
                }}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.cardLabel}>{item.name}</Text>
                  <View style={styles.trendBadge}>
                    <TrendIcon size={13} color={trendColor} />
                    <Text style={[styles.trendText, { color: trendColor }]}>
                      {item.percentageChange !== null
                        ? `${item.percentageChange > 0 ? '+' : ''}${item.percentageChange}%`
                        : '—'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardValue}>
                  {item.currency
                    ? format(item.actual)
                    : item.unit === '%'
                      ? `${Number(item.actual || 0).toFixed(2)}%`
                      : Number(item.actual || 0).toLocaleString()}
                </Text>
                <Text style={styles.cardSub}>
                  Previous period:{' '}
                  {item.currency
                    ? format(item.previous)
                    : item.unit === '%'
                      ? `${Number(item.previous || 0).toFixed(2)}%`
                      : Number(item.previous || 0).toLocaleString()}
                </Text>
              </TouchableOpacity>
            );
          }

          if (item._kind === 'health') {
            return (
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.healthScore}>{item.score}/100 ({item.status})</Text>
                </View>
                <Text style={styles.cardSub}>{item.recommendedAction}</Text>
              </View>
            );
          }

          const titleText =
            item.name ||
            item.storeName ||
            item.category ||
            item.method ||
            item.budgetName ||
            item.date ||
            item.action ||
            `Record #${item._idx + 1}`;

          const primaryAmount =
            item.revenue ??
            item.netSales ??
            item.totalAmount ??
            item.total ??
            item.amount ??
            item.balanceDue ??
            item.expectedRevenue ??
            null;

          return (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {String(titleText)}
                </Text>
                {primaryAmount !== null && (
                  <Text style={styles.cardAmount}>{format(Number(primaryAmount) || 0)}</Text>
                )}
              </View>
              <Text style={styles.cardSub}>
                {[
                  item.sku ? `SKU: ${item.sku}` : null,
                  item.transactionCount !== undefined ? `Tx: ${item.transactionCount}` : null,
                  item.transactions !== undefined ? `Tx: ${item.transactions}` : null,
                  item.quantitySold !== undefined ? `Sold: ${item.quantitySold}` : null,
                  item.grossProfit !== undefined ? `Profit: ${format(item.grossProfit)}` : null,
                  item.status ? `Status: ${item.status}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Tap Export to view full tabular breakdown'}
              </Text>
            </View>
          );
        }}
        ListEmptyComponent={
          !loading && !errorInfo && summaryPairs.length === 0 ? (
            <EmptyState
              title="No data for this period"
              description="Try selecting a wider date range or another store."
            />
          ) : null
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[12] },
  exportBtn: { padding: spacing[2] },
  periodScroll: { flexGrow: 0, marginBottom: spacing[3] },
  periodRow: { gap: spacing[2], paddingRight: spacing[4] },
  periodChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  periodChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  periodText: { fontSize: typography.size.xs, color: colors.gray[700], fontWeight: '500' },
  periodTextActive: { color: colors.white, fontWeight: '600' },
  updatedAt: { fontSize: typography.size.xs, color: colors.gray[400], marginBottom: spacing[3] },
  noticeBox: {
    backgroundColor: colors.warningSoft,
    borderRadius: radius.md,
    padding: spacing[3],
    marginBottom: spacing[3],
  },
  noticeText: { fontSize: typography.size.xs, color: colors.gray[800] },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  summaryCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing[3],
    ...shadows.sm,
  },
  summaryLabel: { fontSize: typography.size.xs, color: colors.gray[500], textTransform: 'capitalize' },
  summaryValue: { fontSize: typography.size.md, fontWeight: '700', color: colors.gray[900], marginTop: 4 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.sm,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing[2] },
  cardLabel: { fontSize: typography.size.xs, color: colors.gray[500], fontWeight: '600', textTransform: 'uppercase' },
  cardValue: { fontSize: typography.size.xl, fontWeight: '700', color: colors.gray[900], marginTop: spacing[1] },
  cardTitle: { fontSize: typography.size.sm, fontWeight: '600', color: colors.gray[900], flex: 1 },
  cardAmount: { fontSize: typography.size.sm, fontWeight: '700', color: colors.primary },
  cardSub: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: spacing[1] },
  trendBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trendText: { fontSize: typography.size.xs, fontWeight: '600' },
  healthScore: { fontSize: typography.size.xs, fontWeight: '700', color: colors.primary },
});
