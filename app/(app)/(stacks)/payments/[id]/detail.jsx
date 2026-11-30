// import React, { useEffect, useState } from 'react';
// import {
//   View,
//   Text,
//   ScrollView,
//   ActivityIndicator,
//   Alert,
//   TouchableOpacity,
//   StyleSheet,
// } from 'react-native';
// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { ArrowLeft, Share2, CreditCard, DollarSign, Clock, CheckCircle, XCircle } from 'lucide-react-native';
// import PaymentService from '../../../../../services/paymentService';
// import { formatCurrency, formatDateTime } from '../../../../../utils/formatters';
// import { Colors, Spacing, Typography, BorderRadius, Shadows } from '../../../../../constants/theme';

// export default function PaymentDetail() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams();
//   const [loading, setLoading] = useState(true);
//   const [payment, setPayment] = useState(null);

//   useEffect(() => {
//     fetchPayment();
//   }, [id]);

//   const fetchPayment = async () => {
//     try {
//       const data = await PaymentService.getPaymentsByTransaction(id);
//       setPayment(data);
//     } catch (error) {
//       Alert.alert('Error', 'Failed to load payment details');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const getStatusStyles = (status) => {
//     const stylesMap = {
//       'PENDING': { container: styles.statusPending, text: styles.statusPendingText, icon: Clock },
//       'COMPLETED': { container: styles.statusCompleted, text: styles.statusCompletedText, icon: CheckCircle },
//       'FAILED': { container: styles.statusFailed, text: styles.statusFailedText, icon: XCircle },
//       'REFUNDED': { container: styles.statusRefunded, text: styles.statusRefundedText, icon: XCircle },
//     };
//     return stylesMap[status] || { container: styles.statusDefault, text: styles.statusDefaultText, icon: Clock };
//   };

//   if (loading) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//       </View>
//     );
//   }

//   if (!payment) {
//     return (
//       <View style={styles.errorContainer}>
//         <Text style={styles.errorText}>Payment not found</Text>
//       </View>
//     );
//   }

//   const statusStyles = getStatusStyles(payment.status);
//   const StatusIcon = statusStyles.icon;

//   return (
//     <ScrollView style={styles.container} contentContainerStyle={styles.content}>
//       <View style={styles.headerCard}>
//         <View style={styles.headerRow}>
//           <View>
//             <Text style={styles.headerLabel}>Payment Number</Text>
//             <Text style={styles.headerNumber}>{payment.paymentNumber}</Text>
//           </View>
//           <View style={[styles.statusBadge, statusStyles.container]}>
//             <StatusIcon size={14} color={statusStyles.text.color} />
//             <Text style={[styles.statusText, statusStyles.text]}>{payment.status}</Text>
//           </View>
//         </View>
//         <Text style={styles.headerDate}>{formatDateTime(payment.processedAt)}</Text>
//       </View>

//       <View style={styles.amountCard}>
//         <Text style={styles.amountLabel}>Amount</Text>
//         <Text style={styles.amountValue}>{formatCurrency(payment.amount)}</Text>
//         {payment.change > 0 && (
//           <Text style={styles.changeText}>Change: {formatCurrency(payment.change)}</Text>
//         )}
//       </View>

//       <View style={styles.detailsCard}>
//         <Text style={styles.sectionTitle}>Payment Details</Text>
//         <View style={styles.detailRow}>
//           <Text style={styles.detailLabel}>Method</Text>
//           <Text style={styles.detailValue}>{payment.method}</Text>
//         </View>
//         <View style={styles.detailRow}>
//           <Text style={styles.detailLabel}>Amount Paid</Text>
//           <Text style={styles.detailValue}>{formatCurrency(payment.amountPaid)}</Text>
//         </View>
//         <View style={styles.detailRow}>
//           <Text style={styles.detailLabel}>Reference</Text>
//           <Text style={styles.detailValue}>{payment.reference}</Text>
//         </View>
//         <View style={styles.detailRow}>
//           <Text style={styles.detailLabel}>Processed By</Text>
//           <Text style={styles.detailValue}>
//             {payment.processedBy?.firstName} {payment.processedBy?.lastName}
//           </Text>
//         </View>
//         <View style={styles.detailRow}>
//           <Text style={styles.detailLabel}>Processed At</Text>
//           <Text style={styles.detailValue}>{formatDateTime(payment.processedAt)}</Text>
//         </View>
//       </View>

//       {payment.cardDetails && (
//         <View style={styles.detailsCard}>
//           <Text style={styles.sectionTitle}>Card Details</Text>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Card Type</Text>
//             <Text style={styles.detailValue}>{payment.cardDetails.cardType}</Text>
//           </View>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Last 4</Text>
//             <Text style={styles.detailValue}>**** {payment.cardDetails.last4}</Text>
//           </View>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Expiry</Text>
//             <Text style={styles.detailValue}>
//               {payment.cardDetails.expiryMonth}/{payment.cardDetails.expiryYear}
//             </Text>
//           </View>
//         </View>
//       )}

//       {payment.transferDetails && (
//         <View style={styles.detailsCard}>
//           <Text style={styles.sectionTitle}>Transfer Details</Text>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Bank</Text>
//             <Text style={styles.detailValue}>{payment.transferDetails.bankName}</Text>
//           </View>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Account</Text>
//             <Text style={styles.detailValue}>{payment.transferDetails.accountNumber}</Text>
//           </View>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Reference</Text>
//             <Text style={styles.detailValue}>{payment.transferDetails.reference}</Text>
//           </View>
//         </View>
//       )}

//       {payment.mobileMoneyDetails && (
//         <View style={styles.detailsCard}>
//           <Text style={styles.sectionTitle}>Mobile Money Details</Text>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Provider</Text>
//             <Text style={styles.detailValue}>{payment.mobileMoneyDetails.provider}</Text>
//           </View>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Phone</Text>
//             <Text style={styles.detailValue}>{payment.mobileMoneyDetails.phoneNumber}</Text>
//           </View>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Transaction ID</Text>
//             <Text style={styles.detailValue}>{payment.mobileMoneyDetails.transactionId}</Text>
//           </View>
//         </View>
//       )}

//       {payment.status === 'REFUNDED' && (
//         <View style={styles.refundCard}>
//           <Text style={styles.sectionTitle}>Refund Information</Text>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Refunded By</Text>
//             <Text style={styles.detailValue}>
//               {payment.refundedBy?.firstName} {payment.refundedBy?.lastName}
//             </Text>
//           </View>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Refunded At</Text>
//             <Text style={styles.detailValue}>{formatDateTime(payment.refundedAt)}</Text>
//           </View>
//           <View style={styles.detailRow}>
//             <Text style={styles.detailLabel}>Reason</Text>
//             <Text style={styles.detailValue}>{payment.refundReason}</Text>
//           </View>
//         </View>
//       )}

//       <View style={styles.actionRow}>
//         <TouchableOpacity style={[styles.actionButton, styles.backButton]} onPress={() => router.back()}>
//           <ArrowLeft size={20} color={Colors.gray700} />
//           <Text style={styles.backButtonText}>Back</Text>
//         </TouchableOpacity>
//         <TouchableOpacity
//           style={[styles.actionButton, styles.shareButton]}
//           onPress={() => {
//             Alert.alert('Share', 'Share functionality coming soon');
//           }}
//         >
//           <Share2 size={20} color={Colors.white} />
//           <Text style={styles.shareButtonText}>Share</Text>
//         </TouchableOpacity>
//       </View>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   content: { padding: Spacing.md },
//   loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   errorText: { color: Colors.gray500 },
//   headerCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadows.sm },
//   headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
//   headerLabel: { fontSize: Typography.sm, color: Colors.gray500 },
//   headerNumber: { fontSize: Typography.xl, fontWeight: 'bold', color: Colors.gray900 },
//   headerDate: { fontSize: Typography.sm, color: Colors.gray500, marginTop: Spacing.sm },
//   statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: BorderRadius.sm, gap: 4 },
//   statusText: { fontSize: Typography.xs, fontWeight: '500' },
//   statusPending: { backgroundColor: Colors.warning + '20' },
//   statusPendingText: { color: Colors.warning },
//   statusCompleted: { backgroundColor: Colors.success + '20' },
//   statusCompletedText: { color: Colors.success },
//   statusFailed: { backgroundColor: Colors.error + '20' },
//   statusFailedText: { color: Colors.error },
//   statusRefunded: { backgroundColor: Colors.warning + '20' },
//   statusRefundedText: { color: Colors.warning },
//   statusDefault: { backgroundColor: Colors.gray200 },
//   statusDefaultText: { color: Colors.gray700 },
//   amountCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, alignItems: 'center', ...Shadows.sm },
//   amountLabel: { fontSize: Typography.sm, color: Colors.gray500 },
//   amountValue: { fontSize: Typography['3xl'], fontWeight: 'bold', color: Colors.primary },
//   changeText: { fontSize: Typography.sm, color: Colors.success, marginTop: Spacing.xs },
//   detailsCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadows.sm },
//   sectionTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.gray900, marginBottom: Spacing.md },
//   detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
//   detailLabel: { fontSize: Typography.sm, color: Colors.gray600 },
//   detailValue: { fontSize: Typography.sm, fontWeight: '500', color: Colors.gray900, flex: 1, textAlign: 'right' },
//   refundCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.warning + '30', ...Shadows.sm },
//   actionRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
//   actionButton: { flex: 1, paddingVertical: Spacing.md, borderRadius: BorderRadius.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
//   backButton: { backgroundColor: Colors.gray200 },
//   backButtonText: { color: Colors.gray700, fontWeight: '600', marginLeft: Spacing.sm },
//   shareButton: { backgroundColor: Colors.primary },
//   shareButtonText: { color: Colors.white, fontWeight: '600', marginLeft: Spacing.sm },
// });





















// app/(app)/(stacks)/payments/[id].jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CreditCard, CheckCircle, XCircle, Clock, RotateCcw, User, Calendar,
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
import Input from '../../../../../components/ui/Input';

const STATUS_STYLES = {
  COMPLETED: { icon: CheckCircle, color: colors.success, bg: colors.successSoft, label: 'Completed' },
  PENDING: { icon: Clock, color: colors.warning, bg: colors.warningSoft, label: 'Pending' },
  FAILED: { icon: XCircle, color: colors.error, bg: colors.errorSoft, label: 'Failed' },
  REFUNDED: { icon: RotateCcw, color: colors.gray[600], bg: colors.gray[100], label: 'Refunded' },
};

export default function PaymentDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { format } = useCurrency();
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refunding, setRefunding] = useState(false);
  const [showRefund, setShowRefund] = useState(false);
  const [refundReason, setRefundReason] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/payments/${id}`);
        setPayment(res.data.data);
      } catch {
        Alert.alert('Error', 'Failed to load payment');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const submitRefund = async () => {
    if (!refundReason.trim()) {
      return Alert.alert('Reason required', 'Please enter a reason for the refund');
    }
    setRefunding(true);
    try {
      await api.post(`/payments/refund/${id}`, { reason: refundReason.trim() });
      const res = await api.get(`/payments/${id}`);
      setPayment(res.data.data);
      setShowRefund(false);
      setRefundReason('');
      Alert.alert('Refunded', 'Payment has been refunded');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Refund failed');
    } finally {
      setRefunding(false);
    }
  };

  if (loading) {
    return (
      <Screen header={<ScreenHeader title="Payment" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }
  if (!payment) {
    return (
      <Screen header={<ScreenHeader title="Payment" showBack />}>
        <View style={styles.center}><Text>Payment not found</Text></View>
      </Screen>
    );
  }

  const s = STATUS_STYLES[payment.status] || STATUS_STYLES.PENDING;
  const StatusIcon = s.icon;
  const canRefund = payment.status === 'COMPLETED';

  return (
    <Screen header={<ScreenHeader title="Payment" showBack />}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero */}
        <Card style={styles.heroCard}>
          <View style={[styles.statusRow, { backgroundColor: s.bg }]}>
            <StatusIcon size={18} color={s.color} />
            <Text style={[styles.statusText, { color: s.color }]}>{s.label}</Text>
          </View>
          <Text style={styles.amount}>{format(payment.amount)}</Text>
          <Text style={styles.paymentNumber}>{payment.paymentNumber}</Text>
          {payment.change > 0 && (
            <Text style={styles.changeText}>Change: {format(payment.change)}</Text>
          )}
        </Card>

        {/* Method details */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Payment details</Text>
          <DetailRow label="Method" value={payment.method?.replace(/_/g, ' ')} />
          <DetailRow label="Amount paid" value={format(payment.amountPaid)} />
          {payment.reference && <DetailRow label="Reference" value={payment.reference} />}
          {payment.transactionId?.transactionNumber && (
            <DetailRow label="Transaction" value={payment.transactionId.transactionNumber} />
          )}
        </Card>

        {/* Card details */}
        {payment.cardDetails && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Card</Text>
            {payment.cardDetails.cardType && (
              <DetailRow label="Type" value={payment.cardDetails.cardType} />
            )}
            {payment.cardDetails.last4 && (
              <DetailRow label="Last 4" value={`**** ${payment.cardDetails.last4}`} />
            )}
            {payment.cardDetails.expiryMonth && (
              <DetailRow
                label="Expiry"
                value={`${payment.cardDetails.expiryMonth}/${payment.cardDetails.expiryYear}`}
              />
            )}
          </Card>
        )}

        {/* Transfer details */}
        {payment.transferDetails && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Transfer</Text>
            {payment.transferDetails.bankName && (
              <DetailRow label="Bank" value={payment.transferDetails.bankName} />
            )}
            {payment.transferDetails.accountNumber && (
              <DetailRow label="Account" value={payment.transferDetails.accountNumber} />
            )}
            {payment.transferDetails.reference && (
              <DetailRow label="Reference" value={payment.transferDetails.reference} />
            )}
          </Card>
        )}

        {/* Mobile money details */}
        {payment.mobileMoneyDetails && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Mobile money</Text>
            {payment.mobileMoneyDetails.provider && (
              <DetailRow label="Provider" value={payment.mobileMoneyDetails.provider} />
            )}
            {payment.mobileMoneyDetails.phoneNumber && (
              <DetailRow label="Phone" value={payment.mobileMoneyDetails.phoneNumber} />
            )}
            {payment.mobileMoneyDetails.transactionId && (
              <DetailRow label="Txn ID" value={payment.mobileMoneyDetails.transactionId} />
            )}
          </Card>
        )}

        {/* Processor */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Processor</Text>
          <View style={styles.processorRow}>
            <User size={16} color={colors.gray[500]} />
            <Text style={styles.processorLabel}>Processed by</Text>
            <Text style={styles.processorValue}>
              {payment.processedBy?.firstName} {payment.processedBy?.lastName}
            </Text>
          </View>
          <View style={styles.processorRow}>
            <Calendar size={16} color={colors.gray[500]} />
            <Text style={styles.processorLabel}>Processed at</Text>
            <Text style={styles.processorValue}>{formatDate(payment.processedAt)}</Text>
          </View>
        </Card>

        {/* Refund info */}
        {payment.status === 'REFUNDED' && (
          <Card style={[styles.section, { backgroundColor: colors.warningSoft, borderWidth: 1, borderColor: colors.warning + '40' }]}>
            <Text style={styles.sectionTitle}>Refund information</Text>
            {payment.refundedBy && (
              <DetailRow
                label="Refunded by"
                value={`${payment.refundedBy.firstName} ${payment.refundedBy.lastName}`}
              />
            )}
            {payment.refundedAt && (
              <DetailRow label="Refunded at" value={formatDate(payment.refundedAt)} />
            )}
            {payment.refundReason && (
              <DetailRow label="Reason" value={payment.refundReason} />
            )}
          </Card>
        )}

        {/* Refund action */}
        {canRefund && !showRefund && (
          <Button
            variant="secondary"
            fullWidth
            onPress={() => setShowRefund(true)}
            icon={<RotateCcw size={16} color={colors.error} />}
            textStyle={{ color: colors.error }}
            style={{ marginTop: spacing[3] }}
          >
            Refund Payment
          </Button>
        )}

        {/* Refund form */}
        {showRefund && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Refund payment</Text>
            <Input
              label="Reason *"
              value={refundReason}
              onChangeText={setRefundReason}
              placeholder="e.g. Customer request, Damaged goods"
              multiline
              numberOfLines={3}
            />
            <View style={styles.refundActions}>
              <Button
                variant="secondary"
                onPress={() => {
                  setShowRefund(false);
                  setRefundReason('');
                }}
                style={{ flex: 1 }}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={refunding}
                onPress={submitRefund}
                style={{ flex: 1 }}
              >
                Confirm Refund
              </Button>
            </View>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroCard: { alignItems: 'center', paddingVertical: spacing[6] },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.full,
    alignSelf: 'center',
  },
  statusText: { fontSize: typography.size.sm, fontWeight: typography.weight.semibold },
  amount: {
    fontSize: typography.size['3xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: spacing[3],
  },
  paymentNumber: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
    marginTop: spacing[1],
    fontFamily: 'monospace',
  },
  changeText: {
    fontSize: typography.size.sm,
    color: colors.success,
    marginTop: spacing[1],
    fontWeight: typography.weight.medium,
  },
  section: { marginTop: spacing[3] },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[3],
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: { fontSize: typography.size.sm, color: colors.gray[600] },
  detailValue: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
    textAlign: 'right',
    flex: 1,
    marginLeft: spacing[3],
  },
  processorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[2],
  },
  processorLabel: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    flex: 1,
  },
  processorValue: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  refundActions: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[3],
  },
});