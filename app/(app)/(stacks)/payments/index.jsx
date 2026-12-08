// app/(app)/(stacks)/payments/index.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  RefreshControl, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Search, CreditCard, ChevronRight, DollarSign,
} from 'lucide-react-native';
import { useBusiness } from '../../../../hooks/useBusiness';
import { useCurrency } from '../../../../hooks/useCurrency';
import { formatDate } from '../../../../utils/formatDate';
import api from '../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import EmptyState from '../../../../components/ui/EmptyState';
import Button from '../../../../components/ui/Button';
import SkeletonCard from '../../../../components/ui/Skeleton';
import PaginationBar from '../../../../components/ui/PaginationBar';

const METHODS = [
  { value: 'CASH', label: 'Cash', emoji: '💵' },
  { value: 'CARD', label: 'Card', emoji: '💳' },
  { value: 'TRANSFER', label: 'Transfer', emoji: '🏦' },
  { value: 'MOBILE_MONEY', label: 'Mobile Money', emoji: '📱' },
  { value: 'CREDIT', label: 'Credit', emoji: '📝' },
];

const METHOD_LOOKUP = Object.fromEntries(METHODS.map((m) => [m.value, m]));

const STATUS_STYLES = {
  COMPLETED: { bg: colors.successSoft, fg: colors.success },
  PENDING: { bg: colors.warningSoft, fg: colors.warning },
  FAILED: { bg: colors.errorSoft, fg: colors.error },
  REFUNDED: { bg: colors.gray[100], fg: colors.gray[600] },
};

export default function PaymentsScreen() {
  const router = useRouter();
  const { activeBusiness } = useBusiness();
  const { format } = useCurrency();
  const [payments, setPayments] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    const rid = ++requestIdRef.current;
    try {
      setError(null);
      const params = { page, limit: 20 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (methodFilter) params.method = methodFilter;
      const res = await api.get('/payments', { params });
      if (rid === requestIdRef.current) {
        setPayments(res.data.data.payments || []);
        const pg = res.data.data?.pagination;
        if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
      }
    } catch (err) {
      if (rid === requestIdRef.current) {
        setError(err?.response?.data?.message || 'Failed to load payments');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, debouncedSearch, methodFilter]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, methodFilter]);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const renderPayment = ({ item }) => {
    const m = METHOD_LOOKUP[item.method] || { label: item.method, emoji: '💰' };
    const s = STATUS_STYLES[item.status] || STATUS_STYLES.PENDING;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/payments/${item._id}`)}
        activeOpacity={0.7}
      >
        <View style={styles.row}>
          <View style={styles.iconWrap}>
            <Text style={styles.emoji}>{m.emoji}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.headerRow}>
              <Text style={styles.paymentNumber}>{item.paymentNumber}</Text>
              <View style={[styles.statusBadge, { backgroundColor: s.bg }]}>
                <Text style={[styles.statusText, { color: s.fg }]}>
                  {item.status}
                </Text>
              </View>
            </View>
            <Text style={styles.method}>{m.label}</Text>
            <Text style={styles.processedBy}>
              {item.processedBy?.firstName} {item.processedBy?.lastName}
            </Text>
          </View>
          <View style={styles.rightCol}>
            <Text style={styles.amount}>{format(item.amount)}</Text>
            <Text style={styles.date}>{formatDate(item.processedAt)}</Text>
          </View>
          <ChevronRight size={18} color={colors.gray[400]} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Screen scroll={false} header={<ScreenHeader title="Payments" showBack />}>
      <View style={styles.searchWrap}>
        <Search size={18} color={colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search payments…"
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={colors.gray[400]}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={styles.chipsScroll}
      >
        <TouchableOpacity
          style={[styles.chip, !methodFilter && styles.chipActive]}
          onPress={() => setMethodFilter(null)}
        >
          <Text style={[styles.chipText, !methodFilter && styles.chipTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        {METHODS.map((m) => {
          const isActive = methodFilter === m.value;
          return (
            <TouchableOpacity
              key={m.value}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => setMethodFilter(isActive ? null : m.value)}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {m.emoji} {m.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading && payments.length === 0 ? (
        <View style={styles.list}>
          {[1, 2, 3, 4].map((k) => (
            <SkeletonCard key={k} style={{ marginBottom: spacing[3] }} />
          ))}
        </View>
      ) : (
        <FlatList
          data={payments}
          keyExtractor={(p) => p._id}
          renderItem={renderPayment}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListFooterComponent={
            <PaginationBar
              page={page}
              totalPages={pagination.pages}
              total={pagination.total}
              loading={loading}
              onPageChange={setPage}
            />
          }
          ListEmptyComponent={
            error ? (
              <EmptyState
                icon={<CreditCard size={40} color={colors.error} />}
                title="Couldn't load payments"
                description={error}
                action={<Button variant="primary" title="Retry" onPress={load} />}
              />
            ) : (
              <EmptyState
                icon={<CreditCard size={40} color={colors.gray[400]} />}
                title="No payments yet"
                description={
                  debouncedSearch || methodFilter
                    ? 'Try a different search or filter'
                    : 'Payments will appear here once processed'
                }
              />
            )
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    fontSize: typography.size.md,
    color: colors.gray[900],
  },
  chipsScroll: {
    paddingHorizontal: spacing[4],
    gap: spacing[2],
    paddingBottom: spacing[3],
  },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    borderWidth: 0.8,
    borderColor: colors.gray[300],
    backgroundColor: colors.gray[100],
    marginRight: spacing[2],
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: typography.size.sm, color: colors.gray[700] },
  chipTextActive: { color: colors.white, fontWeight: typography.weight.medium },
  list: { padding: spacing[4], paddingTop: 0 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[1],
    marginBottom: spacing[2],
    ...shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[0.5] },
  iconWrap: {
    width: 44, height: 44, borderRadius: radius.md,
    backgroundColor: colors.gray[50],
    alignItems: 'center', justifyContent: 'center',
  },
  emoji: { fontSize: 20 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flexWrap: 'wrap',
  },
  paymentNumber: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  statusBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 1,
    borderRadius: radius.sm,
  },
  statusText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  method: { fontSize: typography.size.sm, color: colors.gray[600], marginTop: 2 },
  processedBy: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  rightCol: { alignItems: 'flex-end' },
  amount: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  date: { fontSize: typography.size.xs, color: colors.gray[400], marginTop: 2 },
});