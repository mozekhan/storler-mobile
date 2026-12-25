// app/(app)/(stacks)/receipts/[id]/preview.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import StorlerLoader from '../../../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Print from 'expo-print';
import ViewShot from 'react-native-view-shot';
import {
  Download,
  Share2,
  Printer,
  X,
  QrCode,
  Bluetooth,
} from 'lucide-react-native';
import { useCurrency } from '../../../../../hooks/useCurrency';
import { usePrinter } from '../../../../../hooks/usePrinter';
import { formatDateTime } from '../../../../../utils/formatDate';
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
  shadows,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Button from '../../../../../components/ui/Button';

export default function ReceiptPreviewScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { format } = useCurrency();

  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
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
    setWorking(true);
    try {
      const html = buildReceiptHtml(receipt, format);
      await Print.printAsync({ html });
      await recordPrintedOnServer();
    } catch (err) {
      if (!/cancel/i.test(err?.message || '')) {
        Alert.alert('Print Error', err?.message || 'Unable to print receipt');
      }
    } finally {
      setWorking(false);
    }
  };

  const download = async () => {
    if (!receipt) return;
    setWorking(true);
    try {
      await downloadReceiptPdfFile(receipt, format);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Download failed');
    } finally {
      setWorking(false);
    }
  };

  const share = () => {
    if (!receipt) return;
    promptShareReceiptFormat({
      receipt,
      viewShotRef,
      formatMoney: format,
      onStart: () => setWorking(true),
      onEnd: () => setWorking(false),
    });
  };

  if (loading || !receipt) {
    return (
      <Screen header={<ScreenHeader title="Receipt Preview" showBack />}>
        <View style={styles.center}>
          {loading ? (
            <StorlerLoader />
          ) : (
            <Text>Receipt not found</Text>
          )}
        </View>
      </Screen>
    );
  }

  const payload = buildReceiptPrintPayload(receipt);
  const { store, transaction: txn, items, summary, staff } = payload;
  const qrImg =
    receipt.qrCodeImage ||
    (receipt.qrCode && String(receipt.qrCode).startsWith('data:image') ? receipt.qrCode : null);

  return (
    <Screen
      header={
        <ScreenHeader
          title="Receipt Preview"
          showBack
          rightAction={
            <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
              <X size={22} color={colors.gray[600]} />
            </TouchableOpacity>
          }
        />
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        {/* Paper receipt */}
        <View style={styles.paper}>
          {payload.business?.name ? (
            <>
              <Text style={styles.storeName}>{payload.business.name}</Text>
              {store.name && store.name.toLowerCase() !== payload.business.name.toLowerCase() ? (
                <Text style={styles.storeMeta}>{store.name}{store.code ? ` (${store.code})` : ''}</Text>
              ) : null}
            </>
          ) : (
            <Text style={styles.storeName}>{store.name || 'Store'}</Text>
          )}
          {store.address ? <Text style={styles.storeMeta}>{store.address}</Text> : null}
          {store.phone ? <Text style={styles.storeMeta}>Tel: {store.phone}</Text> : null}
          {store.email ? <Text style={styles.storeMeta}>{store.email}</Text> : null}

          <View style={styles.dashedDivider} />

          <Text style={styles.receiptTitle}>
            {payload.releaseSummary?.isPartialRelease ? 'Partial Release Receipt' : `${receipt.type} Receipt`}
          </Text>
          {payload.releaseSummary?.isPartialRelease && (
            <View style={{ backgroundColor: '#FEF3C7', borderColor: '#F59E0B', borderWidth: 1, borderRadius: 8, padding: 8, marginTop: 6 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#92400E', textAlign: 'center' }}>
                PARTIAL RELEASE • {payload.releaseSummary.remainingTotalQty} item(s) remaining for next release
              </Text>
            </View>
          )}

          <View style={styles.dashedDivider} />

          {/* Transaction info */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Receipt #</Text>
            <Text style={styles.infoValue}>{receipt.receiptNumber || '—'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Transaction</Text>
            <Text style={styles.infoValue}>{txn.number}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Date</Text>
            <Text style={styles.infoValue}>{formatDateTime(txn.createdAt)}</Text>
          </View>
          {txn.invoiceNumber ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Invoice #</Text>
              <Text style={styles.infoValue}>{txn.invoiceNumber}</Text>
            </View>
          ) : null}

          <View style={styles.dashedDivider} />

          {/* Items */}
          <Text style={styles.sectionHeading}>Items</Text>
          {items.map((item, i) => (
            <View key={i} style={styles.itemBlock}>
              <Text style={styles.itemName}>{item.name}</Text>
              <View style={styles.itemMeta}>
                <Text style={styles.itemQty}>
                  {item.quantity} × {format(item.unitPrice)}
                </Text>
                <Text style={styles.itemTotal}>{format(item.totalPrice)}</Text>
              </View>
              {(payload.releaseSummary?.isPartialRelease || item.releasedQuantity > 0) && (
                <View style={styles.itemMeta}>
                  <Text style={{ fontSize: 11, color: '#4B5563' }}>
                    Released: {item.releasedQuantity}/{item.quantity}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: item.remainingQuantity > 0 ? '#B45309' : '#047857' }}>
                    {item.remainingQuantity > 0 ? `Remaining: ${item.remainingQuantity}` : 'Fully Released'}
                  </Text>
                </View>
              )}
            </View>
          ))}

          <View style={styles.dashedDivider} />

          {/* Totals */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Subtotal</Text>
            <Text style={styles.infoValue}>{format(summary.subtotal)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Tax</Text>
            <Text style={styles.infoValue}>{format(summary.taxTotal)}</Text>
          </View>
          {summary.discountTotal > 0 && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Discount</Text>
              <Text style={styles.infoValue}>-{format(summary.discountTotal)}</Text>
            </View>
          )}

          <View style={styles.solidDivider} />

          <View style={styles.infoRow}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalValue}>{format(summary.totalAmount)}</Text>
          </View>

          {summary.amountPaid > 0 && (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Paid</Text>
                <Text style={styles.infoValue}>{format(summary.amountPaid)}</Text>
              </View>
              {summary.changeAmount > 0 && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Change</Text>
                  <Text style={styles.infoValue}>{format(summary.changeAmount)}</Text>
                </View>
              )}
            </>
          )}

          {!!summary.paymentMethod && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Method</Text>
              <Text style={styles.infoValue}>{summary.paymentMethod}</Text>
            </View>
          )}

          {(staff.salesAttendant || staff.financeAttendant) && (
            <>
              <View style={styles.dashedDivider} />
              {staff.salesAttendant && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Sales</Text>
                  <Text style={styles.infoValue}>{staff.salesAttendant.name}</Text>
                </View>
              )}
              {staff.financeAttendant && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Cashier</Text>
                  <Text style={styles.infoValue}>{staff.financeAttendant.name}</Text>
                </View>
              )}
            </>
          )}

          {qrImg && (
            <>
              <View style={styles.dashedDivider} />
              <View style={styles.qrSection}>
                <QrCode size={16} color={colors.gray[600]} />
                <Image source={{ uri: qrImg }} style={styles.qrImage} resizeMode="contain" />
                <Text style={styles.qrHint}>Scan for verification</Text>
              </View>
            </>
          )}

          <View style={styles.dashedDivider} />

          <Text style={styles.footer}>{store.receiptFooter || 'Thank you for your business!'}</Text>
        </View>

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
            loading={working}
            onPress={handleSystemPrint}
            icon={<Printer size={18} color={colors.gray[900]} />}
            style={{ marginTop: spacing[2] }}
          >
            System Print / AirPrint
          </Button>

          <View style={styles.actionRow}>
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                fullWidth
                loading={working}
                onPress={download}
                icon={<Download size={16} color={colors.gray[900]} />}
              >
                PDF
              </Button>
            </View>
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                fullWidth
                loading={working}
                onPress={share}
                icon={<Share2 size={16} color={colors.gray[900]} />}
              >
                Share
              </Button>
            </View>
          </View>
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

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerBtn: { padding: 8 },
  paper: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[6],
    ...shadows.md,
  },
  storeName: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    textAlign: 'center',
  },
  storeMeta: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    textAlign: 'center',
    marginTop: 2,
  },
  dashedDivider: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: colors.gray[300],
    marginVertical: spacing[3],
  },
  solidDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.gray[300],
    marginVertical: spacing[3],
  },
  receiptTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionHeading: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing[2],
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  infoLabel: { fontSize: typography.size.sm, color: colors.gray[600] },
  infoValue: {
    fontSize: typography.size.sm,
    color: colors.gray[900],
    fontWeight: typography.weight.medium,
    textAlign: 'right',
    flex: 1,
    marginLeft: spacing[3],
  },
  totalLabel: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  totalValue: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  itemBlock: {
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  itemName: { fontSize: typography.size.sm, color: colors.gray[900] },
  itemMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  itemQty: { fontSize: typography.size.xs, color: colors.gray[500] },
  itemTotal: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  qrSection: { alignItems: 'center' },
  qrImage: { width: 160, height: 160, marginTop: spacing[2] },
  qrHint: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: spacing[2],
  },
  footer: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    textAlign: 'center',
    fontStyle: 'italic',
  },
  actions: { marginTop: spacing[4] },
  actionRow: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[2],
  },
});
