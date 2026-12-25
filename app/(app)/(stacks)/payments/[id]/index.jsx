// app/(app)/(stacks)/payments/[id]/index.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CheckCircle,
  XCircle,
  Clock,
  RotateCcw,
  User,
  Calendar,
  Receipt,
  ChevronRight,
  AlertCircle,
  Store,
} from 'lucide-react-native';
import { useCurrency } from '../../../../../hooks/useCurrency';
import { formatDate } from '../../../../../utils/formatDate';
import api from '../../../../../services/api';
import {
  colors,
  spacing,
  typography,
  radius,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Card from '../../../../../components/ui/Card';
import Button from '../../../../../components/ui/Button';
import Input from '../../../../../components/ui/Input';
import StorlerLoader from '../../../../../components/ui/StorlerLoader';
import { PermissionAction } from '../../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../../constants/roles';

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
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [refunding, setRefunding] = useState(false);
  const [showRefund, setShowRefund] = useState(false);
  const [refundReason, setRefundReason] = useState('');

  const paymentId = Array.isArray(id) ? id[0] : id;

  const loadPayment = useCallback(async () => {
    if (!paymentId) {
      setErrorMsg('Invalid payment ID.');
      setLoading(false);
      return;
    }
    try {
      setErrorMsg('');
      const res = await api.get(`/payments/${paymentId}`);
      const payload = res.data?.data;
      const p = payload?.payment || (payload?._id ? payload : null);
      setPayment(p);
      setReceipts(Array.isArray(payload?.receipts) ? payload.receipts : []);
      if (!p) {
        setErrorMsg('Payment not found');
      }
    } catch (err) {
      const status = err?.response?.status;
      setPayment(null);
      setReceipts([]);
      setErrorMsg(
        status === 404
          ? 'Payment not found'
          : err?.response?.data?.message || 'Failed to load payment details',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [paymentId]);

  useEffect(() => {
    setLoading(true);
    loadPayment();
  }, [loadPayment]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPayment();
  };

  const submitRefund = async () => {
    if (!refundReason.trim()) {
      return Alert.alert('Reason required', 'Please enter a reason for the refund');
    }
    setRefunding(true);
    try {
      await api.post(`/payments/refund/${paymentId}`, { reason: refundReason.trim() });
      await loadPayment();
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
      <Screen header={<ScreenHeader title="Payment Details" showBack />}>
        <StorlerLoader message="Loading payment…" />
      </Screen>
    );
  }

  if (!payment) {
    return (
      <Screen header={<ScreenHeader title="Payment Details" showBack />}>
        <View style={styles.center}>
          <AlertCircle size={44} color={colors.gray[400]} />
          <Text style={styles.emptyTitle}>{errorMsg || 'Payment not found'}</Text>
          <View style={styles.emptyActions}>
            <Button variant="secondary" onPress={() => router.back()}>
              Go Back
            </Button>
            <Button variant="primary" onPress={loadPayment}>
              Retry
            </Button>
          </View>
        </View>
      </Screen>
    );
  }

  const s = STATUS_STYLES[payment.status] || STATUS_STYLES.PENDING;
  const StatusIcon = s.icon;
  const canRefund = payment.status === 'COMPLETED';
  const processorName = [payment.processedBy?.firstName, payment.processedBy?.lastName]
    .filter(Boolean)
    .join(' ');
  const refundedByName = [payment.refundedBy?.firstName, payment.refundedBy?.lastName]
    .filter(Boolean)
    .join(' ');

  return (
    <Screen header={<ScreenHeader title="Payment Details" showBack />}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Hero */}
        <Card style={styles.heroCard}>
          <View style={[styles.statusRow, { backgroundColor: s.bg }]}>
            <StatusIcon size={18} color={s.color} />
            <Text style={[styles.statusText, { color: s.color }]}>{s.label}</Text>
          </View>
          <Text style={styles.amount}>{format(payment.amount ?? 0)}</Text>
          <Text style={styles.paymentNumber}>{payment.paymentNumber || '—'}</Text>
          {Number(payment.change) > 0 && (
            <Text style={styles.changeText}>Change: {format(payment.change)}</Text>
          )}
        </Card>

        {/* Method details */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Payment details</Text>
          <DetailRow label="Method" value={(payment.method || '—').replace(/_/g, ' ')} />
          <DetailRow label="Amount paid" value={format(payment.amountPaid ?? payment.amount ?? 0)} />
          {payment.storeId?.name && (
            <DetailRow label="Store / Branch" value={payment.storeId.name} />
          )}
          {payment.reference && <DetailRow label="Reference" value={payment.reference} />}
          {payment.transactionId?.transactionNumber && (
            <DetailRow label="Transaction" value={payment.transactionId.transactionNumber} />
          )}
        </Card>

        {/* Card details */}
        {payment.cardDetails && (payment.cardDetails.cardType || payment.cardDetails.last4) && (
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
        {payment.transferDetails &&
          (payment.transferDetails.bankName ||
            payment.transferDetails.accountNumber ||
            payment.transferDetails.reference) && (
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
        {payment.mobileMoneyDetails &&
          (payment.mobileMoneyDetails.provider ||
            payment.mobileMoneyDetails.phoneNumber ||
            payment.mobileMoneyDetails.transactionId) && (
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

        {/* Linked Receipts */}
        {receipts.length > 0 && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Linked Receipts ({receipts.length})</Text>
            {receipts.map((r) => (
              <TouchableOpacity
                key={r._id}
                style={styles.receiptRow}
                onPress={() => router.push(`/receipts/${r._id}`)}
                activeOpacity={0.75}
              >
                <Receipt size={16} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.receiptNum}>{r.receiptNumber}</Text>
                  <Text style={styles.receiptMeta}>
                    {r.type} · {formatDate(r.createdAt)}
                  </Text>
                </View>
                <ChevronRight size={16} color={colors.gray[400]} />
              </TouchableOpacity>
            ))}
          </Card>
        )}

        {/* Processor */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Processor</Text>
          {payment.storeId?.name && (
            <View style={styles.processorRow}>
              <Store size={16} color={colors.gray[500]} />
              <Text style={styles.processorLabel}>Branch</Text>
              <Text style={styles.processorValue}>{payment.storeId.name}</Text>
            </View>
          )}
          <View style={styles.processorRow}>
            <User size={16} color={colors.gray[500]} />
            <Text style={styles.processorLabel}>Processed by</Text>
            <Text style={styles.processorValue}>{processorName || '—'}</Text>
          </View>
          <View style={styles.processorRow}>
            <Calendar size={16} color={colors.gray[500]} />
            <Text style={styles.processorLabel}>Processed at</Text>
            <Text style={styles.processorValue}>
              {formatDate(payment.processedAt || payment.createdAt)}
            </Text>
          </View>
        </Card>

        {/* Refund info */}
        {payment.status === 'REFUNDED' && (
          <Card
            style={[
              styles.section,
              {
                backgroundColor: colors.warningSoft,
                borderWidth: 1,
                borderColor: colors.warning + '40',
              },
            ]}
          >
            <Text style={styles.sectionTitle}>Refund information</Text>
            {refundedByName ? (
              <DetailRow label="Refunded by" value={refundedByName} />
            ) : null}
            {payment.refundedAt && (
              <DetailRow label="Refunded at" value={formatDate(payment.refundedAt)} />
            )}
            {payment.refundReason && (
              <DetailRow label="Reason" value={payment.refundReason} />
            )}
          </Card>
        )}

        {/* Refund action — mixed-access: visible with Not Allowed badge for roles without payment:refund */}
        {canRefund && !showRefund && (
          <PermissionAction
            anyOf={[Permissions.PAYMENT_REFUND]}
            restrictedTitle="Action Not Allowed"
            restrictedMessage="Your current role does not have permission to process refunds. Contact your business administrator if this action is required for your responsibilities."
            onPress={() => setShowRefund(true)}
            style={{
              marginTop: spacing[3],
              backgroundColor: colors.errorSoft || '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FECACA',
              borderRadius: radius.lg || 12,
              paddingVertical: 12,
              paddingHorizontal: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <RotateCcw size={16} color={colors.error} />
            <Text style={{ color: colors.error, fontWeight: '700', fontSize: 14 }}>
              Refund Payment
            </Text>
          </PermissionAction>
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing[6], gap: spacing[3] },
  emptyTitle: { fontSize: typography.size.md, fontWeight: typography.weight.semibold, color: colors.gray[700], textAlign: 'center' },
  emptyActions: { flexDirection: 'row', gap: spacing[3], marginTop: spacing[2] },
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
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingVertical: spacing[2.5] ?? 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  receiptNum: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  receiptMeta: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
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
