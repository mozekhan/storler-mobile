// import React, { useState, useEffect } from "react";
// import {
//   View,
//   Text,
//   FlatList,
//   TouchableOpacity,
//   TextInput,
//   ActivityIndicator,
//   Alert,
//   RefreshControl,
//   StyleSheet,
// } from "react-native";
// import { useRouter } from "expo-router";
// import {
//   Search,
//   Filter,
//   Eye,
//   CreditCard,
//   DollarSign,
// } from "lucide-react-native";
// import PaymentService from "../../../../services/paymentService";
// import { formatCurrency, formatDate } from "../../../../utils/formatters";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
//   Shadows,
// } from "../../../../constants/theme";

// export default function Payments() {
//   const router = useRouter();
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [payments, setPayments] = useState([]);
//   const [searchTerm, setSearchTerm] = useState("");
//   const [filterStatus, setFilterStatus] = useState("all");
//   const [pagination, setPagination] = useState({
//     page: 1,
//     limit: 20,
//     total: 0,
//     pages: 0,
//   });

//   useEffect(() => {
//     fetchPayments();
//   }, [searchTerm, filterStatus]);

//   const fetchPayments = async (page = 1) => {
//     try {
//       const params = {
//         page,
//         limit: 20,
//         status: filterStatus !== "all" ? filterStatus : undefined,
//         search: searchTerm,
//       };
//       Object.keys(params).forEach((key) => {
//         if (!params[key]) delete params[key];
//       });

//       // const result = await PaymentService.getPaymentStats(params);
//       // setPayments(result.byMethod || []);
//       // setPagination(result.pagination || {});
//       const result = await PaymentService.getPayments(params);

//       setPayments(result.payments || []);
//       setPagination(result.pagination);
      
//     } catch (error) {
//       Alert.alert("Error", "Failed to load payments");
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   const onRefresh = () => {
//     setRefreshing(true);
//     fetchPayments(1);
//   };

//   const getPaymentMethodIcon = (method) => {
//     const icons = {
//       CASH: "💵",
//       CARD: "💳",
//       TRANSFER: "🏦",
//       MOBILE_MONEY: "📱",
//       CREDIT: "💳",
//     };
//     return icons[method] || "💰";
//   };

//   const getStatusColor = (status) => {
//     const colors = {
//       PENDING: styles.statusPending,
//       COMPLETED: styles.statusCompleted,
//       FAILED: styles.statusFailed,
//       REFUNDED: styles.statusRefunded,
//     };
//     return colors[status] || styles.statusDefault;
//   };

//   const getStatusTextColor = (status) => {
//     const colors = {
//       PENDING: styles.statusPendingText,
//       COMPLETED: styles.statusCompletedText,
//       FAILED: styles.statusFailedText,
//       REFUNDED: styles.statusRefundedText,
//     };
//     return colors[status] || styles.statusDefaultText;
//   };

//   const renderPayment = ({ item }) => {
//     const statusColor = getStatusColor(item.status);
//     const statusTextColor = getStatusTextColor(item.status);

//     return (
//       <TouchableOpacity
//         style={styles.paymentItem}
//         onPress={() => router.push(`/payments/${item._id}`)}
//       >
//         <View style={styles.paymentRow}>
//           <View style={styles.paymentInfo}>
//             <Text style={styles.paymentNumber}>{item.paymentNumber}</Text>
//             <View style={styles.paymentMethodContainer}>
//               <Text style={styles.paymentMethod}>
//                 {getPaymentMethodIcon(item.method)} {item.method}
//               </Text>
//             </View>
//             <Text style={styles.paymentDate}>
//               {formatDate(item.processedAt)}
//             </Text>
//           </View>
//           <View style={styles.paymentRight}>
//             <Text style={styles.paymentAmount}>
//               {formatCurrency(item.amount)}
//             </Text>
//             <View style={[styles.statusBadge, statusColor]}>
//               <Text style={[styles.statusText, statusTextColor]}>
//                 {item.status}
//               </Text>
//             </View>
//             <Text style={styles.paymentReference}>Ref: {item.reference}</Text>
//           </View>
//         </View>
//       </TouchableOpacity>
//     );
//   };

//   if (loading && !refreshing) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>
//       <View style={styles.header}>
//         <View style={styles.searchContainer}>
//           <Search size={20} color={Colors.gray400} />
//           <TextInput
//             style={styles.searchInput}
//             placeholder="Search payments..."
//             value={searchTerm}
//             onChangeText={setSearchTerm}
//             placeholderTextColor={Colors.gray400}
//           />
//         </View>
//         <TouchableOpacity
//           style={styles.filterButton}
//           onPress={() => {
//             Alert.alert("Filter by Status", "Select a status", [
//               { text: "All", onPress: () => setFilterStatus("all") },
//               { text: "Pending", onPress: () => setFilterStatus("PENDING") },
//               {
//                 text: "Completed",
//                 onPress: () => setFilterStatus("COMPLETED"),
//               },
//               { text: "Failed", onPress: () => setFilterStatus("FAILED") },
//               { text: "Refunded", onPress: () => setFilterStatus("REFUNDED") },
//               { text: "Cancel", style: "cancel" },
//             ]);
//           }}
//         >
//           <Filter
//             size={20}
//             color={filterStatus !== "all" ? Colors.primary : Colors.gray400}
//           />
//         </TouchableOpacity>
//       </View>

//       {filterStatus !== "all" && (
//         <View style={styles.filterChipContainer}>
//           <Text style={styles.filterChipText}>Status: {filterStatus}</Text>
//           <TouchableOpacity onPress={() => setFilterStatus("all")}>
//             <Text style={styles.filterChipClear}>✕</Text>
//           </TouchableOpacity>
//         </View>
//       )}

//       <FlatList
//         style={styles.list}
//         contentContainerStyle={styles.listContent}
//         data={payments}
//         keyExtractor={(item) => item._id}
//         renderItem={renderPayment}
//         refreshControl={
//           <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//         }
//         ListEmptyComponent={() => (
//           <View style={styles.emptyContainer}>
//             <CreditCard size={48} color={Colors.gray300} />
//             <Text style={styles.emptyText}>No payments found</Text>
//           </View>
//         )}
//       />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
//   header: {
//     backgroundColor: Colors.white,
//     padding: Spacing.md,
//     flexDirection: "row",
//     alignItems: "center",
//     ...Shadows.sm,
//   },
//   searchContainer: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.lg,
//     paddingHorizontal: Spacing.md,
//   },
//   searchInput: {
//     flex: 1,
//     paddingVertical: Spacing.sm,
//     paddingHorizontal: Spacing.sm,
//     fontSize: Typography.md,
//   },
//   filterButton: {
//     marginLeft: Spacing.sm,
//     padding: Spacing.sm,
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.lg,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   filterChipContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.white,
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray200,
//   },
//   filterChipText: { fontSize: Typography.sm, color: Colors.primary, flex: 1 },
//   filterChipClear: {
//     fontSize: Typography.md,
//     color: Colors.gray500,
//     paddingHorizontal: Spacing.sm,
//   },
//   list: { flex: 1 },
//   listContent: { padding: Spacing.md },
//   paymentItem: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   paymentRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   paymentInfo: { flex: 1 },
//   paymentNumber: {
//     fontSize: Typography.md,
//     fontWeight: "500",
//     color: Colors.gray900,
//   },
//   paymentMethodContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginTop: 2,
//   },
//   paymentMethod: { fontSize: Typography.sm, color: Colors.gray500 },
//   paymentDate: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 2 },
//   paymentRight: { alignItems: "flex-end" },
//   paymentAmount: {
//     fontSize: Typography.lg,
//     fontWeight: "bold",
//     color: Colors.primary,
//   },
//   statusBadge: {
//     paddingHorizontal: Spacing.sm,
//     paddingVertical: 2,
//     borderRadius: BorderRadius.sm,
//     marginTop: 2,
//   },
//   statusText: { fontSize: Typography.xs, fontWeight: "500" },
//   statusPending: { backgroundColor: Colors.warning + "20" },
//   statusPendingText: { color: Colors.warning },
//   statusCompleted: { backgroundColor: Colors.success + "20" },
//   statusCompletedText: { color: Colors.success },
//   statusFailed: { backgroundColor: Colors.error + "20" },
//   statusFailedText: { color: Colors.error },
//   statusRefunded: { backgroundColor: Colors.warning + "20" },
//   statusRefundedText: { color: Colors.warning },
//   statusDefault: { backgroundColor: Colors.gray200 },
//   statusDefaultText: { color: Colors.gray700 },
//   paymentReference: {
//     fontSize: Typography.xs,
//     color: Colors.gray400,
//     marginTop: 2,
//   },
//   emptyContainer: { paddingVertical: Spacing["4xl"], alignItems: "center" },
//   emptyText: { color: Colors.gray500, marginTop: Spacing.sm },
// });






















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
      const params = { limit: 50 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (methodFilter) params.method = methodFilter;
      const res = await api.get('/payments', { params });
      if (rid === requestIdRef.current) {
        setPayments(res.data.data.payments || []);
      }
    } catch (err) {
      if (rid === requestIdRef.current) {
        setError(err?.response?.data?.message || 'Failed to load payments');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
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
    <Screen header={<ScreenHeader title="Payments" showBack />}>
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
    padding: spacing[3],
    marginBottom: spacing[2],
    ...shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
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