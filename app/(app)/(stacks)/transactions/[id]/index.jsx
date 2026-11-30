// // app/(app)/(stacks)/transactions/[id]/index.jsx
// import React, { useEffect, useState } from "react";
// import {
//   View,
//   Text,
//   ScrollView,
//   StyleSheet,
//   RefreshControl,
//   TouchableOpacity,
// } from "react-native";
// import { useLocalSearchParams, useRouter } from "expo-router";
// import Card from "../../../../../components/ui/Card";
// import Badge from "../../../../../components/ui/Badge";
// import Chip from "../../../../../components/ui/Chip";
// import LoadingSpinner from "../../../../../components/ui/LoadingSpinner";
// import CustomHeader from "../../../../../components/ui/CustomHeader";
// import {
//   List,
//   CreditCard,
//   FileText,
//   Clock,
//   ArrowRight,
// } from "lucide-react-native";
// import useTransactionStore from "../../../../../stores/transactionStore";
// import { formatCurrency, formatDate } from "../../../../../utils/formatters";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   Shadows,
//   BorderRadius,
// } from "../../../../../constants/theme";

// export default function TransactionDetailScreen() {
//   const { id } = useLocalSearchParams();
//   const router = useRouter();
//   const { fetchTransactionWithReceipt, currentTransaction, isLoading } =
//     useTransactionStore();
//   const [refreshing, setRefreshing] = useState(false);

//   useEffect(() => {
//     if (id) {
//       fetchTransactionWithReceipt(id);
//     }
//   }, [id]);

//   const onRefresh = async () => {
//     setRefreshing(true);
//     await fetchTransactionWithReceipt(id);
//     setRefreshing(false);
//   };

//   // Navigation handlers
//   const navigateToItems = () => {
//     router.push(`/transactions/${id}/items`);
//   };

//   const navigateToPayments = () => {
//     router.push(`/transactions/${id}/payments`);
//   };

//   const navigateToReceipts = () => {
//     router.push(`/transactions/${id}/receipts`);
//   };

//   const navigateToTimeline = () => {
//     router.push(`/transactions/${id}/timeline`);
//   };

//   if (isLoading && !currentTransaction) {
//     return <LoadingSpinner />;
//   }

//   if (!currentTransaction) {
//     return (
//       <View style={styles.emptyContainer}>
//         <Text>Transaction not found</Text>
//       </View>
//     );
//   }

//   const transaction = currentTransaction;
//   const receiptData = transaction.receiptData || {};
//   const summary = receiptData.summary || {};
//   const staff = receiptData.staff || {};
//   const timeline = receiptData.timeline || {};

//   // Get status from transaction or receipt data
//   const status = transaction.status || "PENDING";
//   const transactionNumber = transaction.transactionNumber || "N/A";

//   // Get store info
//   const store = transaction.storeId || {};
//   const storeName = store.name || receiptData?.store?.name || "N/A";
//   const storeCode = store.code || "N/A";

//   // Get items from transaction or receipt data
//   const items = transaction.items || receiptData.items || [];
//   const itemsReleased =
//     transaction.itemsReleased || receiptData.releasedItems || [];

//   // Get staff info
//   const salesAttendant =
//     staff.salesAttendant || transaction.salesAttendantId || {};
//   const financeAttendant =
//     staff.financeAttendant || transaction.financeAttendantId || null;
//   const warehouseStaff =
//     staff.warehouseStaff || transaction.warehouseStaffId || null;

//   const salesAttendantName =
//     salesAttendant.name ||
//     `${salesAttendant.firstName || ""} ${salesAttendant.lastName || ""}`.trim() ||
//     "N/A";

//   // Get totals
//   const subtotal = transaction.subtotal || summary.subtotal || 0;
//   const taxTotal = transaction.taxTotal || summary.taxTotal || 0;
//   const totalAmount = transaction.totalAmount || summary.totalAmount || 0;
//   const amountPaid = summary.amountPaid || transaction.amountPaid || 0;
//   const changeAmount = summary.changeAmount || transaction.changeAmount || 0;
//   const paymentMethod =
//     summary.paymentMethod || transaction.paymentMethod || "N/A";

//   // Get timeline
//   const createdAt = transaction.createdAt || timeline.created || new Date();
//   const auditTrail = transaction.auditTrail || [];

//   return (
//     <ScrollView
//       style={styles.container}
//       refreshControl={
//         <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//       }
//     >
//       <CustomHeader title="Transaction Details" />

//       <Card style={styles.headerCard}>
//         <View style={styles.headerRow}>
//           <Text style={styles.transactionNumber}>{transactionNumber}</Text>
//           <Badge status={status}>{status}</Badge>
//         </View>
//         <Text style={styles.date}>{formatDate(createdAt)}</Text>
//       </Card>

//       {/* Quick Navigation Grid */}
//       <View style={styles.quickNavGrid}>
//         <TouchableOpacity style={styles.quickNavItem} onPress={navigateToItems}>
//           <View
//             style={[
//               styles.quickNavIcon,
//               { backgroundColor: Colors.primary + "15" },
//             ]}
//           >
//             <List size={24} color={Colors.primary} />
//           </View>
//           <Text style={styles.quickNavLabel}>Items</Text>
//           <Text style={styles.quickNavCount}>
//             {items.length + itemsReleased.length}
//           </Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={styles.quickNavItem}
//           onPress={navigateToPayments}
//         >
//           <View
//             style={[styles.quickNavIcon, { backgroundColor: "#8B5CF6" + "15" }]}
//           >
//             <CreditCard size={24} color="#8B5CF6" />
//           </View>
//           <Text style={styles.quickNavLabel}>Payments</Text>
//           <Text style={styles.quickNavCount}>
//             {paymentMethod !== "N/A" ? "1" : "0"}
//           </Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={styles.quickNavItem}
//           onPress={navigateToReceipts}
//         >
//           <View
//             style={[styles.quickNavIcon, { backgroundColor: "#EC4899" + "15" }]}
//           >
//             <FileText size={24} color="#EC4899" />
//           </View>
//           <Text style={styles.quickNavLabel}>Receipts</Text>
//           <Text style={styles.quickNavCount}>●</Text>
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={styles.quickNavItem}
//           onPress={navigateToTimeline}
//         >
//           <View
//             style={[
//               styles.quickNavIcon,
//               { backgroundColor: Colors.warning + "15" },
//             ]}
//           >
//             <Clock size={24} color={Colors.warning} />
//           </View>
//           <Text style={styles.quickNavLabel}>Timeline</Text>
//           <Text style={styles.quickNavCount}>●</Text>
//         </TouchableOpacity>
//       </View>

//       <Card style={styles.sectionCard}>
//         <Text style={styles.sectionTitle}>Store</Text>
//         <Text style={styles.storeName}>{storeName}</Text>
//         <Text style={styles.storeCode}>Code: {storeCode}</Text>
//       </Card>

//       <Card style={styles.sectionCard}>
//         <View style={styles.totalsGrid}>
//           <View style={styles.totalItem}>
//             <Text style={styles.totalLabel}>Subtotal</Text>
//             <Text style={styles.totalValue}>{formatCurrency(subtotal)}</Text>
//           </View>
//           <View style={styles.totalItem}>
//             <Text style={styles.totalLabel}>Tax</Text>
//             <Text style={styles.totalValue}>{formatCurrency(taxTotal)}</Text>
//           </View>
//           <View style={[styles.totalItem, styles.totalHighlight]}>
//             <Text style={styles.totalLabel}>Total</Text>
//             <Text style={styles.totalAmount}>
//               {formatCurrency(totalAmount)}
//             </Text>
//           </View>
//         </View>
//       </Card>

//       <Card style={styles.sectionCard}>
//         <Text style={styles.sectionTitle}>
//           Items ({items.length + itemsReleased.length})
//         </Text>
//         {[...items, ...itemsReleased].slice(0, 3).map((item, index) => (
//           <View key={index} style={styles.itemRow}>
//             <View style={styles.itemInfo}>
//               <Text style={styles.itemName}>{item.name || "Item"}</Text>
//               <Text style={styles.itemSku}>SKU: {item.sku || "N/A"}</Text>
//               <Text style={styles.itemQuantity}>Qty: {item.quantity || 0}</Text>
//             </View>
//             <View style={styles.itemPrice}>
//               <Text style={styles.itemUnitPrice}>
//                 {formatCurrency(item.unitPrice || 0)}
//               </Text>
//               <Text style={styles.itemTotal}>
//                 {formatCurrency(
//                   item.totalPrice || (item.unitPrice || 0) * (item.quantity || 0) || 0,
//                 )}
//               </Text>
//             </View>
//           </View>
//         ))}
//         {items.length + itemsReleased.length > 3 && (
//           <TouchableOpacity
//             style={styles.viewMoreButton}
//             onPress={navigateToItems}
//           >
//             <Text style={styles.viewMoreText}>
//               View all {items.length + itemsReleased.length} items
//             </Text>
//             <ArrowRight size={16} color={Colors.primary} />
//           </TouchableOpacity>
//         )}
//       </Card>

//       <Card style={styles.sectionCard}>
//         <Text style={styles.sectionTitle}>Staff</Text>
//         <View style={styles.staffRow}>
//           <View style={styles.staffItem}>
//             <Text style={styles.staffLabel}>Sales Attendant</Text>
//             <Text style={styles.staffName}>{salesAttendantName}</Text>
//           </View>
//           {financeAttendant && (
//             <View style={styles.staffItem}>
//               <Text style={styles.staffLabel}>Finance Attendant</Text>
//               <Text style={styles.staffName}>
//                 {financeAttendant.name ||
//                   `${financeAttendant.firstName || ""} ${financeAttendant.lastName || ""}`.trim() ||
//                   "N/A"}
//               </Text>
//             </View>
//           )}
//           {warehouseStaff && (
//             <View style={styles.staffItem}>
//               <Text style={styles.staffLabel}>Warehouse Staff</Text>
//               <Text style={styles.staffName}>
//                 {warehouseStaff.name ||
//                   `${warehouseStaff.firstName || ""} ${warehouseStaff.lastName || ""}`.trim() ||
//                   "N/A"}
//               </Text>
//             </View>
//           )}
//         </View>
//       </Card>

//       {paymentMethod !== "N/A" && (
//         <Card style={styles.sectionCard}>
//           <Text style={styles.sectionTitle}>Payment</Text>
//           <View style={styles.paymentGrid}>
//             <View style={styles.paymentItem}>
//               <Text style={styles.paymentLabel}>Method</Text>
//               <Chip>{paymentMethod}</Chip>
//             </View>
//             <View style={styles.paymentItem}>
//               <Text style={styles.paymentLabel}>Amount Paid</Text>
//               <Text>{formatCurrency(amountPaid)}</Text>
//             </View>
//             {changeAmount > 0 && (
//               <View style={styles.paymentItem}>
//                 <Text style={styles.paymentLabel}>Change</Text>
//                 <Text style={styles.changeText}>
//                   {formatCurrency(changeAmount)}
//                 </Text>
//               </View>
//             )}
//           </View>
//         </Card>
//       )}

//       <Card style={styles.sectionCard}>
//         <Text style={styles.sectionTitle}>Audit Trail</Text>
//         {auditTrail.slice(0, 3).map((entry, index) => (
//           <View key={index} style={styles.auditEntry}>
//             <Text style={styles.auditAction}>{entry.action || "Update"}</Text>
//             <Text style={styles.auditTime}>
//               {formatDate(entry.timestamp || new Date())}
//             </Text>
//           </View>
//         ))}
//         {auditTrail.length > 3 && (
//           <Text style={styles.viewMore}>+ {auditTrail.length - 3} more</Text>
//         )}
//       </Card>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: { 
//     flex: 1, 
//     backgroundColor: Colors.gray50
//   },
//   emptyContainer: { 
//     flex: 1, 
//     justifyContent: "center", 
//     alignItems: "center" 
//   },
//   headerCard: { 
//     margin: 16, 
//     marginBottom: 8 
//   },
//   headerRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   transactionNumber: { 
//     fontSize: 18, 
//     fontWeight: "bold" 
//   },
//   date: { 
//     fontSize: 14, 
//     color: Colors.gray500,
//     marginTop: 4 
//   },
//   quickNavGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     marginHorizontal: 16,
//     marginVertical: 8,
//     gap: 8,
//   },
//   quickNavItem: {
//     flex: 1,
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     alignItems: "center",
//     ...Shadows.sm,
//   },
//   quickNavIcon: {
//     width: 48,
//     height: 48,
//     borderRadius: BorderRadius.full,
//     alignItems: "center",
//     justifyContent: "center",
//     marginBottom: Spacing.xs,
//   },
//   quickNavLabel: {
//     fontSize: Typography.sm,
//     fontWeight: "500",
//     color: Colors.gray700,
//   },
//   quickNavCount: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//     marginTop: 2,
//   },
//   sectionCard: { 
//     marginHorizontal: 16, 
//     marginVertical: 4 
//   },
//   sectionTitle: { 
//     fontSize: 16, 
//     fontWeight: "600", 
//     marginBottom: 12 
//   },
//   totalsGrid: { 
//     flexDirection: "row", 
//     justifyContent: "space-between" 
//   },
//   totalItem: { 
//     flex: 1, 
//     alignItems: "center" 
//   },
//   totalHighlight: {
//     backgroundColor: Colors.primary + "20",
//     borderRadius: 8,
//     padding: 8,
//   },
//   totalLabel: { 
//     fontSize: 12, 
//     color: Colors.gray500
//   },
//   totalValue: { 
//     fontSize: 16, 
//     fontWeight: "500" 
//   },
//   totalAmount: { 
//     fontSize: 20, 
//     fontWeight: "bold", 
//     color: Colors.primary 
//   },
//   itemRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     paddingVertical: 8,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray200,
//   },
//   itemInfo: { 
//     flex: 1 
//   },
//   itemName: { 
//     fontSize: 14, 
//     fontWeight: "500" 
//   },
//   itemSku: { 
//     fontSize: 12, 
//     color: Colors.gray500
//   },
//   itemQuantity: { 
//     fontSize: 12, 
//     color: Colors.gray500
//   },
//   itemPrice: { 
//     alignItems: "flex-end" 
//   },
//   itemUnitPrice: { 
//     fontSize: 12, 
//     color: Colors.gray500
//   },
//   itemTotal: { 
//     fontSize: 14, 
//     fontWeight: "500" 
//   },
//   viewMoreButton: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     paddingTop: Spacing.sm,
//     marginTop: Spacing.xs,
//   },
//   viewMoreText: {
//     color: Colors.primary,
//     fontWeight: "600",
//     marginRight: Spacing.xs,
//   },
//   staffRow: { 
//     gap: 8 
//   },
//   staffItem: { 
//     paddingVertical: 4 
//   },
//   staffLabel: { 
//     fontSize: 12, 
//     color: Colors.gray500
//   },
//   staffName: { 
//     fontSize: 14, 
//     fontWeight: "500" 
//   },
//   paymentGrid: { 
//     flexDirection: "row", 
//     flexWrap: "wrap", 
//     gap: 12 
//   },
//   paymentItem: { 
//     minWidth: "45%" 
//   },
//   paymentLabel: { 
//     fontSize: 12, 
//     color: Colors.gray500
//   },
//   changeText: { 
//     color: Colors.success, 
//     fontWeight: "600" 
//   },
//   auditEntry: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     paddingVertical: 4,
//   },
//   auditAction: { 
//     fontSize: 14 
//   },
//   auditTime: { 
//     fontSize: 12, 
//     color: Colors.gray500
//   },
//   viewMore: { 
//     fontSize: 14, 
//     color: Colors.primary, 
//     marginTop: 8 
//   },
//   storeName: { 
//     fontSize: 16, 
//     fontWeight: "500" 
//   },
//   storeCode: { 
//     fontSize: 14, 
//     color: Colors.gray500
//   },
// });























// app/(app)/(stacks)/transactions/[id].jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CheckCircle, Clock, Package, DollarSign, User, Store,
  ChevronRight, Printer, XCircle,
} from 'lucide-react-native';
import { useCurrency } from '../../../../../hooks/useCurrency';
import { formatDate } from '../../../../../utils/formatDate';
import api from '../../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Card from '../../../../../components/ui/Card';
import Button from '../../../../../components/ui/Button';

const STATUS_COLORS = {
  PENDING: colors.warning, SALES_QR: colors.info, PAID: colors.primary,
  PAYMENT_QR: colors.primary, RELEASE_QR: colors.warning, INVOICE_QR: colors.success,
  COMPLETED: colors.success, CANCELLED: colors.error, REFUNDED: colors.error,
};

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { format } = useCurrency();
  const [txn, setTxn] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/transactions/${id}`);
        setTxn(res.data.data.transaction || res.data.data);
      } catch (err) {
        Alert.alert('Error', 'Failed to load transaction');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <Screen header={<ScreenHeader title="Transaction" showBack />}>
        <View style={styles.centered}><Text>Loading…</Text></View>
      </Screen>
    );
  }
  if (!txn) {
    return (
      <Screen header={<ScreenHeader title="Transaction" showBack />}>
        <View style={styles.centered}><Text>Not found</Text></View>
      </Screen>
    );
  }

  const statusColor = STATUS_COLORS[txn.status] || colors.gray[500];

  return (
    <Screen header={<ScreenHeader title={txn.transactionNumber} showBack />}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Status hero */}
        <View style={[styles.hero, { backgroundColor: statusColor + '15' }]}>
          <CheckCircle size={32} color={statusColor} />
          <Text style={[styles.heroStatus, { color: statusColor }]}>
            {txn.status?.replace(/_/g, ' ')}
          </Text>
          <Text style={styles.heroAmount}>{format(txn.totalAmount)}</Text>
          <Text style={styles.heroDate}>{formatDate(txn.createdAt)}</Text>
        </View>

        {/* Timeline */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Workflow</Text>
          <TimelineStep
            icon={CheckCircle}
            label="Sales QR Generated"
            done={!!txn.salesQRGeneratedAt}
            timestamp={txn.salesQRGeneratedAt}
          />
          <TimelineStep
            icon={DollarSign}
            label="Payment Received"
            done={txn.paymentStatus === 'PAID'}
            timestamp={txn.paymentTimestamp}
          />
          <TimelineStep
            icon={Package}
            label="Stock Released"
            done={txn.warehouseStatus === 'RELEASED'}
            timestamp={txn.releaseTimestamp}
          />
          <TimelineStep
            icon={CheckCircle}
            label="Completed"
            done={txn.status === 'COMPLETED'}
            timestamp={txn.status === 'COMPLETED' ? txn.updatedAt : null}
            last
          />
        </Card>

        {/* Items */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Items ({txn.items?.length || 0})</Text>
          {txn.items?.map((item, i) => (
            <View key={i} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemMeta}>SKU: {item.sku} · Qty: {item.quantity}</Text>
              </View>
              <Text style={styles.itemTotal}>{format(item.totalPrice)}</Text>
            </View>
          ))}
        </Card>

        {/* Totals */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Summary</Text>
          <TotalRow label="Subtotal" value={format(txn.subtotal)} />
          <TotalRow label="Tax" value={format(txn.taxTotal)} />
          {txn.discountTotal > 0 && <TotalRow label="Discount" value={`-${format(txn.discountTotal)}`} />}
          <View style={styles.divider} />
          <TotalRow label="Total" value={format(txn.totalAmount)} bold />
          {txn.amountPaid > 0 && (
            <>
              <TotalRow label="Amount Paid" value={format(txn.amountPaid)} />
              {txn.changeAmount > 0 && (
                <TotalRow label="Change" value={format(txn.changeAmount)} />
              )}
            </>
          )}
        </Card>

        {/* People */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Staff</Text>
          {txn.salesAttendantId && (
            <PersonRow icon={User} label="Sales" person={txn.salesAttendantId} />
          )}
          {txn.financeAttendantId && (
            <PersonRow icon={DollarSign} label="Cashier" person={txn.financeAttendantId} />
          )}
          {txn.warehouseStaffId && (
            <PersonRow icon={Package} label="Warehouse" person={txn.warehouseStaffId} />
          )}
        </Card>

        {/* QR Codes */}
        {txn.salesQRData && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>QR Codes</Text>
            <Text style={styles.qrHint}>
              These QR codes contain the signed transaction payload
            </Text>
            <QRRow label="Sales" qr={txn.salesQRData} />
            {txn.paymentQRData && <QRRow label="Payment" qr={txn.paymentQRData} />}
            {txn.releaseQRData && <QRRow label="Release" qr={txn.releaseQRData} />}
            {txn.invoiceQRData && <QRRow label="Invoice" qr={txn.invoiceQRData} />}
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

function TimelineStep({ icon: Icon, label, done, timestamp, last }) {
  return (
    <View style={styles.timelineRow}>
      <View style={styles.timelineLeft}>
        <View style={[styles.timelineDot, done && styles.timelineDotDone]}>
          {done ? (
            <CheckCircle size={14} color={colors.white} />
          ) : (
            <Clock size={14} color={colors.gray[400]} />
          )}
        </View>
        {!last && <View style={[styles.timelineLine, done && styles.timelineLineDone]} />}
      </View>
      <View style={styles.timelineBody}>
        <Text style={[styles.timelineLabel, !done && { color: colors.gray[400] }]}>
          {label}
        </Text>
        {timestamp && (
          <Text style={styles.timelineTime}>{formatDate(timestamp)}</Text>
        )}
      </View>
    </View>
  );
}

function TotalRow({ label, value, bold }) {
  return (
    <View style={styles.totalRow}>
      <Text style={[styles.totalLabel, bold && { fontWeight: typography.weight.bold }]}>
        {label}
      </Text>
      <Text style={[styles.totalValue, bold && { fontWeight: typography.weight.bold, color: colors.primary, fontSize: typography.size.lg }]}>
        {value}
      </Text>
    </View>
  );
}

function PersonRow({ icon: Icon, label, person }) {
  return (
    <View style={styles.personRow}>
      <Icon size={16} color={colors.gray[400]} />
      <Text style={styles.personLabel}>{label}</Text>
      <Text style={styles.personName}>
        {person.firstName} {person.lastName}
      </Text>
    </View>
  );
}

function QRRow({ label, qr }) {
  return (
    <View style={styles.qrRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.qrLabel}>{label}</Text>
        <Text style={styles.qrPreview} numberOfLines={1}>
          {qr.substring(0, 40)}…
        </Text>
      </View>
      <ChevronRight size={18} color={colors.gray[400]} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hero: {
    borderRadius: radius.xl,
    padding: spacing[6],
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  heroStatus: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing[2],
  },
  heroAmount: {
    fontSize: typography.size['3xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: spacing[2],
  },
  heroDate: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
    marginTop: spacing[1],
  },
  card: { marginBottom: spacing[3] },
  cardTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[3],
  },
  timelineRow: { flexDirection: 'row', minHeight: 56 },
  timelineLeft: { alignItems: 'center', width: 32 },
  timelineDot: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: colors.gray[200],
    alignItems: 'center', justifyContent: 'center',
  },
  timelineDotDone: { backgroundColor: colors.success },
  timelineLine: {
    width: 2, flex: 1,
    backgroundColor: colors.gray[200],
    marginVertical: 2,
  },
  timelineLineDone: { backgroundColor: colors.success },
  timelineBody: { flex: 1, paddingLeft: spacing[3], paddingBottom: spacing[3] },
  timelineLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  timelineTime: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: typography.size.sm, color: colors.gray[900] },
  itemMeta: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  itemTotal: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing[1],
  },
  totalLabel: { fontSize: typography.size.sm, color: colors.gray[600] },
  totalValue: { fontSize: typography.size.sm, color: colors.gray[900] },
  divider: {
    height: 1, backgroundColor: colors.border,
    marginVertical: spacing[2],
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2],
    gap: spacing[2],
  },
  personLabel: {
    fontSize: typography.size.sm, color: colors.gray[500],
    width: 80,
  },
  personName: {
    flex: 1, fontSize: typography.size.sm,
    fontWeight: typography.weight.medium, color: colors.gray[900],
  },
  qrHint: {
    fontSize: typography.size.xs, color: colors.gray[500],
    marginBottom: spacing[3],
  },
  qrRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: spacing[3],
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  qrLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  qrPreview: {
    fontSize: typography.size.xs, color: colors.gray[400],
    fontFamily: 'monospace', marginTop: 2,
  },
});