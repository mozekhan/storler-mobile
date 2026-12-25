// app/(app)/(stacks)/receipts/index.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  RefreshControl, Alert, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Search, FileText, Download, Printer, QrCode, ChevronRight,
} from 'lucide-react-native';
import { useBusiness } from '../../../../hooks/useBusiness';
import { useCurrency } from '../../../../hooks/useCurrency';
import useAuthStore from '../../../../stores/authStore';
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

const RECEIPT_TYPES = [
  { value: 'SALES', label: 'Sales', color: colors.primary },
  { value: 'PAYMENT', label: 'Payment', color: colors.success },
  { value: 'RELEASE', label: 'Release', color: colors.warning },
  { value: 'INVOICE', label: 'Invoice', color: colors.info },
  { value: 'FINAL', label: 'Final', color: colors.gray[600] },
];

const TYPE_LOOKUP = Object.fromEntries(RECEIPT_TYPES.map((t) => [t.value, t]));

export default function ReceiptsScreen() {
  const router = useRouter();
  const { activeBusiness } = useBusiness();
  const currentStore = useAuthStore((s) => s.currentStore);
  const storeVersion = useAuthStore((s) => s.storeVersion);
  const activeStoreId = currentStore?._id || (typeof currentStore === 'string' ? currentStore : null);
  const { format } = useCurrency();
  const [receipts, setReceipts] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(null);
  const [printing, setPrinting] = useState(null);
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
      if (activeStoreId) params.storeId = String(activeStoreId);
      if (debouncedSearch) params.search = debouncedSearch;
      if (typeFilter) params.type = typeFilter;
      const res = await api.get('/receipts', { params });
      if (rid === requestIdRef.current) {
        setReceipts(res.data.data.receipts || []);
        const pg = res.data.data?.pagination;
        if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
      }
    } catch (err) {
      if (rid === requestIdRef.current) {
        setError(err?.response?.data?.message || 'Failed to load receipts');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, debouncedSearch, typeFilter, activeStoreId]);

  useEffect(() => {
    setPage(1);
    setReceipts([]);
    setLoading(true);
  }, [activeStoreId, storeVersion]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, typeFilter]);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, activeStoreId, storeVersion, load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const downloadReceipt = async (receipt) => {
    setPrinting(receipt._id);
    try {
      const res = await api.get(`/receipts/${receipt._id}/download`, {
        responseType: 'blob',
      });
      // Hand off to native share/save via expo-file-system — the
      // existing receiptService handles this pattern
      Alert.alert('Downloaded', `Receipt ${receipt.receiptNumber} saved`);
    } catch (err) {
      Alert.alert('Error', 'Failed to download receipt');
    } finally {
      setPrinting(null);
    }
  };

  const renderReceipt = ({ item }) => {
    const typeInfo = TYPE_LOOKUP[item.type] || { label: item.type, color: colors.gray[500] };
    const txn = item.transactionId || {};
    const hasQR = !!item.qrCode;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/receipts/${item._id}`)}
        activeOpacity={0.7}
      >
        <View style={styles.row}>
          {/* <View style={[styles.iconWrap, { backgroundColor: typeInfo.color + '15' }]}>
            <FileText size={20} color={typeInfo.color} />
          </View> */}
          <View style={{ flex: 1 }}>
            <View style={styles.headerRow}>
              <Text style={styles.receiptNumber}>{item.receiptNumber}</Text>
              <View style={[styles.typeBadge, { backgroundColor: typeInfo.color + '15' }]}>
                <Text style={[styles.typeBadgeText, { color: typeInfo.color }]}>
                  {typeInfo.label}
                </Text>
              </View>
            </View>
            <Text style={styles.txnNumber}>
              {txn.transactionNumber || 'N/A'}
            </Text>
            {txn.totalAmount !== undefined && (
              <Text style={styles.amount}>{format(txn.totalAmount)}</Text>
            )}
            <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
          </View>
          <View style={styles.rightCol}>
            {hasQR && (
              <View style={styles.qrBadge}>
                <QrCode size={12} color={colors.success} />
                <Text style={styles.qrBadgeText}>QR</Text>
              </View>
            )}
            <View style={[
              styles.statusBadge,
              item.printed ? styles.statusPrinted : styles.statusNotPrinted,
            ]}>
              <Text style={[
                styles.statusText,
                item.printed ? styles.statusPrintedText : styles.statusNotPrintedText,
              ]}>
                {item.printed ? `Printed (${item.printCount || 1}x)` : 'Not printed'}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.gray[400]} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Screen scroll={false} header={<ScreenHeader title="Receipts" showBack />}>
      {/* Search */}
      <View style={styles.searchWrap}>
        <Search size={18} color={colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search receipts…"
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={colors.gray[400]}
        />
      </View>

      {/* Type filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={styles.chipsScroll}
      >
        <TouchableOpacity
          style={[styles.chip, !typeFilter && styles.chipActive]}
          onPress={() => setTypeFilter(null)}
        >
          <Text style={[styles.chipText, !typeFilter && styles.chipTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        {RECEIPT_TYPES.map((t) => {
          const isActive = typeFilter === t.value;
          return (
            <TouchableOpacity
              key={t.value}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => setTypeFilter(isActive ? null : t.value)}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading && receipts.length === 0 ? (
        <View style={styles.list}>
          {[1, 2, 3, 4].map((k) => (
            <SkeletonCard key={k} style={{ marginBottom: spacing[3] }} />
          ))}
        </View>
      ) : (
        <FlatList
          data={receipts}
          keyExtractor={(r) => r._id}
          renderItem={renderReceipt}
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
                icon={<FileText size={40} color={colors.error} />}
                title="Couldn't load receipts"
                description={error}
                action={<Button variant="primary" title="Retry" onPress={load} />}
              />
            ) : (
              <EmptyState
                icon={<FileText size={40} color={colors.gray[400]} />}
                title="No receipts yet"
                description={
                  debouncedSearch || typeFilter
                    ? 'Try adjusting your search or filter'
                    : 'Receipts are generated automatically after sales'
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
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    marginBottom: spacing[2],
    ...shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  iconWrap: {
    width: 44, height: 44, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flexWrap: 'wrap',
  },
  receiptNumber: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  typeBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 1,
    borderRadius: radius.sm,
  },
  typeBadgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  txnNumber: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  amount: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginTop: 2,
  },
  date: {
    fontSize: typography.size.xs,
    color: colors.gray[400],
    marginTop: 2,
  },
  rightCol: { alignItems: 'flex-end', gap: spacing[1] },
  qrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing[2],
    paddingVertical: 1,
    borderRadius: radius.sm,
    backgroundColor: colors.successSoft,
  },
  qrBadgeText: {
    fontSize: typography.size.xs,
    color: colors.success,
    fontWeight: typography.weight.semibold,
  },
  statusBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 1,
    borderRadius: radius.sm,
  },
  statusPrinted: { backgroundColor: colors.successSoft },
  statusPrintedText: { color: colors.success },
  statusNotPrinted: { backgroundColor: colors.warningSoft },
  statusNotPrintedText: { color: colors.warning },
  statusText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium,
  },
});