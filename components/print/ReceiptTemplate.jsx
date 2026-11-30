import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';

const ReceiptTemplate = ({ transaction, store, type = 'sales' }) => {
  const renderSalesReceipt = () => (
    <View style={styles.receipt}>
      <Text style={styles.storeName}>{store?.name || 'Store'}</Text>
      <Text style={styles.receiptType}>Sales Receipt</Text>
      <View style={styles.divider} />

      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Transaction</Text>
          <Text style={styles.detailValue}>{transaction.transactionNumber}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Date</Text>
          <Text style={styles.detailValue}>
            {formatDateTime(transaction.salesTimestamp || transaction.createdAt)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Attendant</Text>
          <Text style={styles.detailValue}>
            {transaction.salesAttendantId?.firstName} {transaction.salesAttendantId?.lastName}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      {transaction.items?.map((item, index) => (
        <View key={index} style={styles.itemRow}>
          <View style={styles.itemInfo}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemQuantity}>x{item.quantity}</Text>
          </View>
          <Text style={styles.itemPrice}>{formatCurrency(item.totalPrice)}</Text>
        </View>
      ))}

      <View style={styles.divider} />

      <View style={styles.totalsContainer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Subtotal</Text>
          <Text style={styles.totalValue}>{formatCurrency(transaction.subtotal)}</Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Tax</Text>
          <Text style={styles.totalValue}>{formatCurrency(transaction.taxTotal)}</Text>
        </View>
        <View style={[styles.totalRow, styles.grandTotalRow]}>
          <Text style={styles.grandTotalLabel}>Total</Text>
          <Text style={styles.grandTotalValue}>{formatCurrency(transaction.totalAmount)}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      {/* CRITICAL: use salesQRData (raw signed string) for the QR encoder.
       *  The backend's `salesQR` field is a rendered PNG data-URL. */}
      {transaction.salesQRData && (
        <View style={styles.qrContainer}>
          <Text style={styles.qrLabel}>Scan QR Code for Payment</Text>
          <QRCode
            value={transaction.salesQRData}
            size={120}
            color={Colors.black}
            backgroundColor={Colors.white}
          />
        </View>
      )}

      <View style={styles.divider} />

      <Text style={styles.footer}>
        {store?.receiptFooter || 'Thank you for your purchase!'}
      </Text>
    </View>
  );

  const renderPaymentReceipt = () => (
    <View style={styles.receipt}>
      <Text style={styles.storeName}>{store?.name || 'Store'}</Text>
      <Text style={styles.receiptType}>Payment Receipt</Text>
      <View style={styles.divider} />

      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Transaction</Text>
          <Text style={styles.detailValue}>{transaction.transactionNumber}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Date</Text>
          <Text style={styles.detailValue}>
            {formatDateTime(transaction.paymentTimestamp || transaction.createdAt)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Cashier</Text>
          <Text style={styles.detailValue}>
            {transaction.financeAttendantId?.firstName} {transaction.financeAttendantId?.lastName}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.totalsContainer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Payment Method</Text>
          <Text style={styles.totalValue}>{transaction.paymentMethod}</Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Amount Paid</Text>
          <Text style={styles.totalValue}>{formatCurrency(transaction.amountPaid)}</Text>
        </View>
        {transaction.changeAmount > 0 && (
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Change</Text>
            <Text style={styles.totalValue}>{formatCurrency(transaction.changeAmount)}</Text>
          </View>
        )}
      </View>

      <View style={styles.divider} />

      {transaction.paymentQRData && (
        <View style={styles.qrContainer}>
          <Text style={styles.qrLabel}>Scan QR Code for Collection</Text>
          <QRCode
            value={transaction.paymentQRData}
            size={120}
            color={Colors.black}
            backgroundColor={Colors.white}
          />
        </View>
      )}

      <View style={styles.divider} />
      <Text style={styles.footer}>
        {store?.receiptFooter || 'Thank you for your purchase!'}
      </Text>
    </View>
  );

  const renderInvoice = () => (
    <View style={styles.receipt}>
      <Text style={styles.storeName}>{store?.name || 'Store'}</Text>
      <Text style={styles.receiptType}>Final Invoice</Text>
      <View style={styles.divider} />

      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Invoice #</Text>
          <Text style={styles.detailValue}>{transaction.finalInvoiceNumber || 'N/A'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Transaction</Text>
          <Text style={styles.detailValue}>{transaction.transactionNumber}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Date</Text>
          <Text style={styles.detailValue}>
            {formatDateTime(transaction.releaseTimestamp || transaction.createdAt)}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Items Released</Text>

      {transaction.itemsReleased?.map((release, index) => {
        const item = transaction.items?.find(
          (i) => (i.productId?._id || i.productId) === (release.productId?._id || release.productId)
        );
        return (
          <View key={index} style={styles.itemRow}>
            <Text style={styles.itemName}>
              {item?.name || release.productName || 'Unknown'}
            </Text>
            <Text style={styles.itemPrice}>x{release.quantityReleased}</Text>
          </View>
        );
      })}

      <View style={styles.divider} />

      <View style={styles.totalsContainer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Released By</Text>
          <Text style={styles.totalValue}>
            {transaction.warehouseStaffId?.firstName} {transaction.warehouseStaffId?.lastName}
          </Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalValue}>{formatCurrency(transaction.totalAmount)}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      {transaction.invoiceQRData && (
        <View style={styles.qrContainer}>
          <Text style={styles.qrLabel}>Invoice QR</Text>
          <QRCode
            value={transaction.invoiceQRData}
            size={120}
            color={Colors.black}
            backgroundColor={Colors.white}
          />
        </View>
      )}

      <View style={styles.divider} />

      <Text style={styles.footer}>
        {store?.receiptFooter || 'Thank you for your purchase!'}
      </Text>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {type === 'sales' && renderSalesReceipt()}
      {type === 'payment' && renderPaymentReceipt()}
      {(type === 'invoice' || type === 'release') && renderInvoice()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.gray100 },
  content: { padding: Spacing.md },
  receipt: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  storeName: {
    fontSize: Typography.xl,
    fontWeight: 'bold',
    color: Colors.gray900,
    textAlign: 'center',
  },
  receiptType: {
    fontSize: Typography.md,
    color: Colors.gray500,
    textAlign: 'center',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.gray700,
    marginBottom: Spacing.sm,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray300,
    marginVertical: Spacing.md,
  },
  detailsContainer: { gap: Spacing.xs },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { fontSize: Typography.sm, color: Colors.gray500 },
  detailValue: {
    fontSize: Typography.sm,
    fontWeight: '500',
    color: Colors.gray900,
    flexShrink: 1,
    textAlign: 'right',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray50,
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: Typography.sm, color: Colors.gray900 },
  itemQuantity: { fontSize: Typography.xs, color: Colors.gray500 },
  itemPrice: { fontSize: Typography.sm, fontWeight: '500', color: Colors.gray900 },
  totalsContainer: { gap: 2 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  totalLabel: { fontSize: Typography.sm, color: Colors.gray600 },
  totalValue: { fontSize: Typography.sm, color: Colors.gray900 },
  grandTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Colors.gray300,
    paddingTop: Spacing.sm,
    marginTop: Spacing.xs,
  },
  grandTotalLabel: { fontSize: Typography.md, fontWeight: 'bold', color: Colors.gray900 },
  grandTotalValue: { fontSize: Typography.md, fontWeight: 'bold', color: Colors.primary },
  qrContainer: { alignItems: 'center', paddingVertical: Spacing.sm },
  qrLabel: { fontSize: Typography.xs, color: Colors.gray500, marginBottom: Spacing.sm },
  footer: { fontSize: Typography.xs, color: Colors.gray500, textAlign: 'center' },
});

export default ReceiptTemplate;