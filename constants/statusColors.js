// constants/statusColors.js
import { Colors } from './theme';

/**
 * Single source of truth for transaction status → color mapping.
 * Enum from models/Transaction.js:
 *   PENDING, SALES_QR, PAID, PAYMENT_QR, RELEASE_QR, INVOICE_QR,
 *   COMPLETED, CANCELLED, REFUNDED
 */
export const TRANSACTION_STATUSES = [
  { value: 'PENDING',     label: 'Pending' },
  { value: 'SALES_QR',    label: 'Sales QR' },
  { value: 'PAID',        label: 'Paid' },
  { value: 'PAYMENT_QR',  label: 'Payment QR' },
  { value: 'RELEASE_QR',  label: 'Release QR' },
  { value: 'INVOICE_QR',  label: 'Invoice QR' },   // ← was missing
  { value: 'COMPLETED',   label: 'Completed' },
  { value: 'CANCELLED',   label: 'Cancelled' },
  { value: 'REFUNDED',    label: 'Refunded' },
];

export const STATUS_COLORS = {
  PENDING:    { bg: '#FEF3C7', text: '#92400E' },
  SALES_QR:   { bg: '#DBEAFE', text: '#1E40AF' },
  PAID:       { bg: '#EDE9FE', text: '#5B21B6' },
  PAYMENT_QR: { bg: '#EDE9FE', text: '#5B21B6' },
  RELEASE_QR: { bg: '#FCE4EC', text: '#831843' },
  INVOICE_QR: { bg: '#F0FDF4', text: '#166534' },  // ← was missing
  COMPLETED:  { bg: '#D1FAE5', text: '#065F46' },
  CANCELLED:  { bg: '#FEE2E2', text: '#991B1B' },
  REFUNDED:   { bg: '#FEE2E2', text: '#991B1B' },
};

export const getStatusColor = (status) => {
  const c = STATUS_COLORS[status];
  return c ? { container: { backgroundColor: c.bg }, text: { color: c.text } } : {
    container: { backgroundColor: Colors.gray200 },
    text: { color: Colors.gray700 },
  };
};

export const getStatusBadgeVariant = (status) => {
  const map = {
    PENDING: 'warning',
    SALES_QR: 'info',
    PAID: 'info',
    PAYMENT_QR: 'info',
    RELEASE_QR: 'info',
    INVOICE_QR: 'info',
    COMPLETED: 'success',
    CANCELLED: 'error',
    REFUNDED: 'error',
  };
  return map[status] || 'default';
};