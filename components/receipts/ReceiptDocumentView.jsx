// components/receipts/ReceiptDocumentView.jsx
// Dedicated off-screen receipt document rendered purely for PNG image export (Share as Image).
// Contains ONLY the clean receipt document (zero nav bars, zero buttons, zero modal/dashboard chrome),
// matching the Enterprise Web receipt layout and strict per-field Store -> Business fallback.

import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import ViewShot from 'react-native-view-shot';
import { buildReceiptPrintPayload } from '../../utils/receiptPrintHelper';
import { formatDateTime } from '../../utils/formatDate';

const ReceiptDocumentView = forwardRef(function ReceiptDocumentView(
  { receipt, formatMoney = (v) => String(Number(v || 0).toFixed(2)) },
  ref,
) {
  if (!receipt) return null;
  const payload = buildReceiptPrintPayload(receipt);
  const isPartial = Boolean(payload.releaseSummary?.isPartialRelease);
  const showRelease = isPartial || payload.type === 'RELEASE' || payload.releaseSummary?.totalReleasedQty > 0;
  const qrSrc =
    receipt?.qrCodeImage ||
    payload.qrCodeImage ||
    (receipt?.qrCode && String(receipt.qrCode).startsWith('data:image') ? receipt.qrCode : null);

  const showStoreLine =
    payload.store.name &&
    payload.business.name &&
    payload.store.name.toLowerCase() !== payload.business.name.toLowerCase();

  return (
    <View style={styles.offscreenHost} pointerEvents="none">
      <ViewShot
        ref={ref}
        options={{ format: 'png', quality: 1, result: 'tmpfile' }}
        style={styles.paper}
      >
        <View collapsable={false} style={styles.inner}>
          {/* Canonical Business Heading + Active Store Contact (per-field fallback) */}
          <View style={styles.headerBlock}>
            {payload.business.logoUrl && payload.settings?.showLogo !== false ? (
              <Image
                source={{ uri: payload.business.logoUrl }}
                style={styles.logo}
                resizeMode="contain"
              />
            ) : null}
            <Text style={styles.bizName}>
              {(payload.business.name || payload.store.name || 'STORLER').toUpperCase()}
            </Text>
            {showStoreLine ? (
              <Text style={styles.storeName}>
                {payload.store.name}
                {payload.store.code ? ` (${payload.store.code})` : ''}
              </Text>
            ) : null}
            {payload.store.address ? <Text style={styles.metaCenter}>{payload.store.address}</Text> : null}
            {(payload.store.phone || payload.store.email) ? (
              <Text style={styles.metaCenter}>
                {[payload.store.phone ? `Tel: ${payload.store.phone}` : '', payload.store.email]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>
            ) : null}
          </View>

          <View style={styles.solidRule} />
          <Text style={styles.receiptTitle}>
            {isPartial ? 'PARTIAL RELEASE RECEIPT' : `${payload.type || 'PAYMENT'} RECEIPT`}
          </Text>
          <View style={styles.dashedRule} />

          {/* Meta */}
          <Row label="Receipt #" value={payload.receiptNumber} bold />
          {payload.transaction.number ? (
            <Row label="Transaction #" value={payload.transaction.number} bold />
          ) : null}
          <Row label="Date" value={formatDateTime(payload.transaction.createdAt)} />
          {payload.customer?.name ? <Row label="Customer" value={payload.customer.name} /> : null}
          {payload.summary.paymentMethod ? (
            <Row label="Method" value={String(payload.summary.paymentMethod).replace(/_/g, ' ')} />
          ) : null}

          <View style={styles.dashedRule} />

          {/* 4-Column Item Table matching Enterprise Web */}
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colItem]}>Item</Text>
            <Text style={[styles.th, styles.colQty]}>Qty</Text>
            <Text style={[styles.th, styles.colPrice]}>Price</Text>
            <Text style={[styles.th, styles.colTotal]}>Total</Text>
          </View>

          {(payload.items || []).map((item, idx) => (
            <View key={idx} style={styles.itemRow}>
              <View style={styles.itemTop}>
                <Text style={[styles.td, styles.colItem, styles.itemName]}>{item.name}</Text>
                <Text style={[styles.td, styles.colQty]}>{item.quantity}</Text>
                <Text style={[styles.td, styles.colPrice]}>{formatMoney(item.unitPrice)}</Text>
                <Text style={[styles.td, styles.colTotal, styles.bold]}>{formatMoney(item.totalPrice)}</Text>
              </View>
              {showRelease ? (
                <Text
                  style={[
                    styles.relMeta,
                    { color: item.remainingQuantity > 0 ? '#B45309' : '#047857' },
                  ]}
                >
                  Released: {item.releasedQuantity}/{item.quantity}
                  {item.remainingQuantity > 0 ? ` • Remaining: ${item.remainingQuantity}` : ' • Complete'}
                </Text>
              ) : null}
            </View>
          ))}

          {/* Remaining / Unreleased Items */}
          {Array.isArray(payload.remainingItems) && payload.remainingItems.length > 0 ? (
            <View style={styles.unreleasedBox}>
              <Text style={styles.unreleasedTitle}>UNRELEASED / REMAINING ITEMS</Text>
              {payload.remainingItems.map((rem, idx) => (
                <View key={idx} style={styles.remRow}>
                  <Text style={styles.remName}>
                    {rem.name} ({rem.quantityReleased}/{rem.quantityOrdered} rel)
                  </Text>
                  <Text style={styles.remQty}>{rem.quantityRemaining} left</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.dashedRule} />

          {/* Totals */}
          <Row label="Subtotal" value={formatMoney(payload.summary.subtotal)} />
          {payload.summary.discountTotal > 0 ? (
            <Row label="Discount" value={`-${formatMoney(payload.summary.discountTotal)}`} />
          ) : null}
          {payload.summary.taxTotal > 0 ? (
            <Row label="Tax" value={formatMoney(payload.summary.taxTotal)} />
          ) : null}
          <View style={styles.solidRule} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalVal}>{formatMoney(payload.summary.totalAmount)}</Text>
          </View>
          {payload.summary.amountPaid > 0 ? (
            <Row label="Amount Paid" value={formatMoney(payload.summary.amountPaid)} />
          ) : null}
          {payload.summary.changeAmount > 0 ? (
            <Row label="Change" value={formatMoney(payload.summary.changeAmount)} />
          ) : null}

          {/* QR */}
          {qrSrc && payload.settings?.showQrCode !== false ? (
            <View style={styles.qrBlock}>
              <View style={styles.dashedRule} />
              <Image source={{ uri: qrSrc }} style={styles.qrImg} resizeMode="contain" />
              <Text style={styles.metaCenter}>Scan QR to verify receipt</Text>
            </View>
          ) : null}

          <View style={styles.dashedRule} />
          <Text style={styles.footerText}>{payload.store.receiptFooter}</Text>
          <Text style={styles.poweredBy}>Powered by Storler</Text>
        </View>
      </ViewShot>
    </View>
  );
});

function Row({ label, value, bold = false }) {
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={[styles.metaValue, bold && styles.bold]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  offscreenHost: {
    position: 'absolute',
    left: -9999,
    top: 0,
    width: 380,
    opacity: 1,
  },
  paper: {
    width: 380,
    backgroundColor: '#FFFFFF',
  },
  inner: {
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  headerBlock: {
    alignItems: 'center',
    marginBottom: 8,
  },
  logo: {
    width: 56,
    height: 44,
    marginBottom: 6,
  },
  bizName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  storeName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
    textAlign: 'center',
  },
  metaCenter: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    marginTop: 2,
  },
  solidRule: {
    borderBottomWidth: 1.2,
    borderBottomColor: '#0F172A',
    marginVertical: 8,
  },
  dashedRule: {
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    borderStyle: 'dashed',
    marginVertical: 8,
  },
  receiptTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: 0.9,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2.5,
    gap: 8,
  },
  metaLabel: {
    fontSize: 11.5,
    color: '#64748B',
  },
  metaValue: {
    fontSize: 11.5,
    color: '#0F172A',
    textAlign: 'right',
    flexShrink: 1,
  },
  bold: {
    fontWeight: '700',
    color: '#0F172A',
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    paddingBottom: 4,
    marginBottom: 4,
  },
  th: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F172A',
  },
  itemRow: {
    paddingVertical: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E2E8F0',
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  td: {
    fontSize: 11,
    color: '#0F172A',
  },
  itemName: {
    fontWeight: '600',
  },
  colItem: { flex: 1.9, paddingRight: 4 },
  colQty: { width: 34, textAlign: 'right', paddingRight: 4 },
  colPrice: { width: 72, textAlign: 'right', paddingRight: 4 },
  colTotal: { width: 78, textAlign: 'right' },
  relMeta: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  unreleasedBox: {
    marginTop: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 6,
    padding: 8,
  },
  unreleasedTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#92400E',
    textAlign: 'center',
    marginBottom: 4,
  },
  remRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  remName: { fontSize: 10.5, color: '#0F172A', flex: 1 },
  remQty: { fontSize: 10.5, fontWeight: '700', color: '#B45309' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  totalLabel: { fontSize: 14, fontWeight: '900', color: '#0F172A' },
  totalVal: { fontSize: 14, fontWeight: '900', color: '#0F172A' },
  qrBlock: {
    alignItems: 'center',
    marginTop: 4,
  },
  qrImg: {
    width: 132,
    height: 132,
    marginVertical: 6,
  },
  footerText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
    marginTop: 2,
  },
  poweredBy: {
    fontSize: 10,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
  },
});

export default ReceiptDocumentView;
