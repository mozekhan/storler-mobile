// At the top of formatters.js
export { formatDate, formatDateTime, formatTime, formatDateShort } from './formatDate';

export { getStatusColor, getStatusBadgeVariant } from '../constants/statusColors';

/**
 * Currency formatter.
 *
 * ⚠️ PREFER useCurrency() hook over this function — the hook reads the
 * active store's currency automatically. Use this function only in
 * non-component code (utilities, one-off scripts).
 *
 * Round 10 #3/#5: was hardcoded to ₦/NGN and 0 decimals. Now respects
 * the caller-supplied currency and always shows 2 decimals (receipts
 * must not round to whole units).
 */
export const formatCurrency = (amount, currency = 'NGN') => {
  if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
    currency = currency || 'NGN';
    try {
      return new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(0);
    } catch {
      return '0.00';
    }
  }
  try {
    return new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(amount));
  } catch {
    // Invalid ISO currency code (e.g. from a free-text StoreForm field)
    return `${Number(amount).toFixed(2)}`;
  }
};

export const formatPhoneNumber = (phone) => {
  if (!phone) return 'N/A';

  const cleaned = phone.replace(/\D/g, '');
  const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);

  if (match) {
    return `(${match[1]}) ${match[2]}-${match[3]}`;
  }

  return phone;
};

export const formatTimeAgo = (date) => {
  if (!date) return 'N/A';

  const d = new Date(date);
  if (isNaN(d.getTime())) return 'N/A';

  const now = new Date();
  const diff = now - d;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (seconds < 60) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  if (months < 12) return `${months}mo ago`;
  return `${years}y ago`;
};

export const formatNumber = (num) => {
  if (num === undefined || num === null) return '0';
  return new Intl.NumberFormat('en-US').format(num);
};

export const formatPercentage = (num) => {
  if (num === undefined || num === null) return '0%';
  return `${(num * 100).toFixed(1)}%`;
};

export const truncateText = (text, maxLength = 50) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const capitalize = (text) => {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

export const getInitials = (firstName, lastName) => {
  if (!firstName && !lastName) return '?';
  return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
};

