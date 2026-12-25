// app/(app)/(stacks)/receipts/[id]/index.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import StorlerLoader from '../../../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Print from 'expo-print';
import ViewShot from 'react-native-view-shot';
import {
  FileText,
  Download,
  Share2,
  Printer,
  CheckCircle,
  Eye,
  Bluetooth,
} from 'lucide-react-native';
import { useCurrency } from '../../../../../hooks/useCurrency';
import { usePrinter } from '../../../../../hooks/usePrinter';
import { formatDate } from '../../../../../utils/formatDate';
import {
  buildReceiptPrintPayload,
  buildReceiptHtml,
  downloadReceiptPdfFile,
  promptShareReceiptFormat,
} from '../../../../../utils/receiptPrintHelper';
import BluetoothPrinterModal from '../../../../../components/print/BluetoothPrinterModal';
import ReceiptDocumentView from '../../../../../components/receipts/ReceiptDocumentView';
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

const TYPE_COLORS = {
  SALES: colors.primary,
  PAYMENT: colors.success,
  RELEASE: colors.warning,
  INVOICE: colors.info,
  FINAL: colors.gray[600],
};

export default function ReceiptDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { format } = useCurrency();

  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [systemPrinting, setSystemPrinting] = useState(false);
  const [markingPrinted, setMarkingPrinted] = useState(false);
  const viewShotRef = useRef(null);

  const {
    isPrinterConnected,
    printerDevice,
    printerModalVisible,
    printReceiptData,
    printReceiptType,
    openPrintModal,
    closePrintModal,
    handlePrintComplete,
  } = usePrinter();

  const loadReceipt = useCallback(async () => {
    try {
      const res = await api.get(`/receipts/${id}`);
      setReceipt(res.data.data);
    } catch {
      Alert.alert('Error', 'Failed to load receipt');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadReceipt();
  }, [loadReceipt]);

  const recordPrintedOnServer = useCallback(async () => {
    try {
      await api.post(`/receipts/${id}/print`);
      await loadReceipt();
    } catch {}
  }, [id, loadReceipt]);

  const handleBluetoothPrint = () => {
    if (!receipt) return;
    const payload = buildReceiptPrintPayload(receipt);
    openPrintModal(payload, receipt.type || 'SALES');
  };

  const handleSystemPrint = async () => {
    if (!receipt) return;
    setSystemPrinting(true);
    try {
      const html = buildReceiptHtml(receipt, format);
      await Print.printAsync({ html });
      await recordPrintedOnServer();
    } catch (err) {
      if (!/cancel/i.test(err?.message || '')) {
        Alert.alert('Print Error', err?.message || 'Failed to open system print dialog');
      }
    } finally {
      setSystemPrinting(false);
    }
  };

  const download = async () => {
    if (!receipt) return;
    setDownloading(true);
    try {
      await downloadReceiptPdfFile(receipt, format);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Failed to download receipt PDF');
    } finally {
      setDownloading(false);
    }
  };

  const shareReceipt = () => {
    if (!receipt) return;
    promptShareReceiptFormat({
      receipt,
      viewShotRef,
      formatMoney: format,
      onStart: () => setDownloading(true),
      onEnd: () => setDownloading(false),
    });
  };

  const markPrinted = async () => {
    setMarkingPrinted(true);
    try {
      await api.post(`/receipts/${id}/print`);
      await loadReceipt();
    } catch {
      Alert.alert('Error', 'Failed to mark as printed');
    } finally {
      setMarkingPrinted(false);
    }
  };

  if (loading) {
    return (
      <Screen header={<ScreenHeader title="Receipt" showBack />}>
        <View style={styles.center}>
          <StorlerLoader />
        </View>
      </Screen>
    );
  }

  if (!receipt) {
    return (
      <Screen header={<ScreenHeader title="Receipt" showBack />}>
        <View style={styles.center}>
          <Text>Receipt not found</Text>
        </View>
      </Screen>
    );
  }

  const typeColor = TYPE_COLORS[receipt.type] || colors.gray[500];
  const txn = receipt.transactionId || {};
  const data = receipt.receiptData || {};
  const receiptCurrency = data.store?.currency || txn.currency || null;
  const fmt = (val) => format(val, receiptCurrency);
  const items = Array.isArray(data.items) && data.items.length > 0 ? data.items : txn.items || [];
  const qrImg =
    receipt.qrCodeImage ||
    (receipt.qrCode && String(receipt.qrCode).startsWith('data:image') ? receipt.qrCode : null);

  return (
    <Screen
      header={
        <ScreenHeader
          title="Receipt Details"
          showBack
          rightAction={
            <TouchableOpacity
              onPress={handleBluetoothPrint}
              style={styles.headerBtn}
              accessibilityLabel="Print receipt"
            >
              <Printer size={20} color={colors.primary} />
            </TouchableOpacity>
          }
        />
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View>
        {/* Hero */}
        <Card style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={[styles.heroIcon, { backgroundColor: typeColor + '15' }]}>
              <FileText size={28} color={typeColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.receiptNumber}>{receipt.receiptNumber}</Text>
              <Text style={[styles.typeLabel, { color: typeColor }]}>
                {receipt.type} Receipt
              </Text>
              <Text style={styles.date}>{formatDate(receipt.createdAt)}</Text>
            </View>
            {receipt.printed && (
              <View style={styles.printedBadge}>
                <CheckCircle size={14} color={colors.success} />
                <Text style={styles.printedBadgeText}>
                  Printed ({receipt.printCount || 1}x)
                </Text>
              </View>
            )}
          </View>
        </Card>

        {/* QR Code */}
        {qrImg && (
          <Card style={styles.qrCard}>
            <Text style={styles.sectionTitle}>QR Code</Text>
            <View style={styles.qrContainer}>
              <Image
                source={{ uri: qrImg }}
                style={styles.qrImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.qrHint}>
              Scan this to verify and continue the transaction
            </Text>
          </Card>
        )}

        {/* Transaction info */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Transaction</Text>
          <DetailRow label="Transaction #" value={txn.transactionNumber || data.transaction?.number || '—'} />
          <DetailRow label="Status" value={(txn.status || data.transaction?.status || '—').replace(/_/g, ' ')} />
          {(data.pricingSummarySnapshot?.priceListName || txn.pricingSummarySnapshot?.priceListName) && (
            <DetailRow
              label="Price List"
              value={data.pricingSummarySnapshot?.priceListName || txn.pricingSummarySnapshot?.priceListName}
            />
          )}
          {(data.summary?.subtotal !== undefined || txn.subtotal !== undefined) && (
            <DetailRow label="Subtotal" value={fmt(data.summary?.subtotal ?? txn.subtotal ?? 0)} />
          )}
          {Number(data.summary?.discountTotal ?? txn.discountTotal ?? 0) > 0 && (
            <DetailRow
              label="Discount"
              value={`-${fmt(data.summary?.discountTotal ?? txn.discountTotal ?? 0)}`}
            />
          )}
          {Number(data.summary?.taxTotal ?? txn.taxTotal ?? 0) > 0 && (
            <DetailRow label="Tax" value={fmt(data.summary?.taxTotal ?? txn.taxTotal ?? 0)} />
          )}
          {(data.summary?.totalAmount !== undefined || txn.totalAmount !== undefined) && (
            <DetailRow
              label="Total"
              value={fmt(data.summary?.totalAmount ?? txn.totalAmount ?? 0)}
              bold
            />
          )}
        </Card>

        {/* Items summary */}
        {items.length > 0 && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Items ({items.length})</Text>
            {data.releaseSummary?.isPartialRelease && (
              <View style={{ backgroundColor: '#FEF3C7', borderColor: '#F59E0B', borderWidth: 1, borderRadius: 8, padding: 8, marginBottom: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#92400E' }}>
                  Partial Release · {data.releaseSummary.remainingTotalQty} item(s) remaining for next release
                </Text>
              </View>
            )}
            {items.map((item, i) => {
              const qty = Number(item.quantity || 0);
              const rel = Number(item.releasedQuantity || 0);
              const rem = item.remainingQuantity !== undefined ? Number(item.remainingQuantity) : Math.max(0, qty - rel);
              return (
                <View key={i} style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.name || item.productId?.name || 'Item'}</Text>
                    <Text style={styles.itemMeta}>
                      {qty} {item.unitName || (item.unitCode && item.unitCode !== 'BASE' ? item.unitCode : '×')} {fmt(item.unitPrice || 0)}
                      {Number(item.discountAmount || 0) > 0 ? ` · -${fmt(item.discountAmount)}` : ''}
                    </Text>
                    {(data.releaseSummary?.isPartialRelease || rel > 0) && (
                      <Text style={{ fontSize: 11, fontWeight: '600', color: rem > 0 ? '#B45309' : '#047857', marginTop: 2 }}>
                        Released: {rel}/{qty} · {rem > 0 ? `Remaining: ${rem}` : 'Fully Released'}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.itemTotal}>
                    {fmt(item.totalPrice ?? qty * (item.unitPrice || 0))}
                  </Text>
                </View>
              );
            })}
          </Card>
        )}
        </View>

        {/* Print info */}
        {receipt.printed && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Print info</Text>
            <DetailRow label="Printed at" value={formatDate(receipt.printedAt)} />
            <DetailRow
              label="Printed by"
              value={`${receipt.printedBy?.firstName || ''} ${receipt.printedBy?.lastName || ''}`.trim() || '—'}
            />
            <DetailRow label="Print count" value={String(receipt.printCount || 0)} />
          </Card>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <Button
            variant="primary"
            fullWidth
            onPress={handleBluetoothPrint}
            icon={<Bluetooth size={18} color={colors.white} />}
          >
            {isPrinterConnected && printerDevice?.name
              ? `Print via Bluetooth (${printerDevice.name})`
              : 'Print via Bluetooth Printer'}
          </Button>

          <Button
            variant="secondary"
            fullWidth
            onPress={() => router.push(`/receipts/${id}/preview`)}
            icon={<Eye size={18} color={colors.gray[900]} />}
            style={{ marginTop: spacing[2] }}
          >
            Preview & Print
          </Button>

          <Button
            variant="secondary"
            fullWidth
            loading={systemPrinting}
            onPress={handleSystemPrint}
            icon={<Printer size={18} color={colors.gray[900]} />}
            style={{ marginTop: spacing[2] }}
          >
            System Print / AirPrint
          </Button>

          <Button
            variant="ghost"
            fullWidth
            loading={downloading}
            onPress={download}
            icon={<Download size={18} color={colors.primary} />}
            style={{ marginTop: spacing[2] }}
          >
            Download PDF
          </Button>

          <Button
            variant="ghost"
            fullWidth
            loading={downloading}
            onPress={shareReceipt}
            icon={<Share2 size={18} color={colors.primary} />}
            style={{ marginTop: spacing[1] }}
          >
            Share Receipt (PDF / Image)
          </Button>

          {!receipt.printed && (
            <Button
              variant="ghost"
              fullWidth
              loading={markingPrinted}
              onPress={markPrinted}
              icon={<CheckCircle size={18} color={colors.gray[600]} />}
              style={{ marginTop: spacing[1] }}
            >
              Mark as Printed
            </Button>
          )}
        </View>
      </ScrollView>

      <ReceiptDocumentView ref={viewShotRef} receipt={receipt} formatMoney={format} />

      <BluetoothPrinterModal
        visible={printerModalVisible}
        onClose={closePrintModal}
        receiptData={printReceiptData}
        receiptType={printReceiptType || receipt.type || 'SALES'}
        onPrintComplete={() => {
          handlePrintComplete();
          recordPrintedOnServer();
        }}
      />
    </Screen>
  );
}

function DetailRow({ label, value, bold }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, bold && styles.detailValueBold]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerBtn: { padding: 8 },
  heroCard: { marginBottom: spacing[3] },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptNumber: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  typeLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    marginTop: 2,
  },
  date: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  printedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.successSoft,
  },
  printedBadgeText: {
    fontSize: typography.size.xs,
    color: colors.success,
    fontWeight: typography.weight.semibold,
  },
  qrCard: { marginBottom: spacing[3], alignItems: 'center' },
  qrContainer: {
    marginTop: spacing[3],
    padding: spacing[3],
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qrImage: { width: 200, height: 200 },
  qrHint: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: spacing[3],
    textAlign: 'center',
  },
  section: { marginBottom: spacing[3] },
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
    color: colors.gray[900],
    fontWeight: typography.weight.medium,
  },
  detailValueBold: {
    color: colors.primary,
    fontWeight: typography.weight.bold,
    fontSize: typography.size.md,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemName: { fontSize: typography.size.sm, color: colors.gray[900] },
  itemMeta: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  itemTotal: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  actions: { marginTop: spacing[3] },
});
