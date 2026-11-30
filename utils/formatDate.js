// utils/formatDate.js
import { format } from 'date-fns';

/**
 * Single date formatter. Replaces:
 *   - formatters.js formatDate (which ignored its format arg)
 *   - dateUtils.js (crashed on import — date-fns not installed)
 *
 * Use this everywhere a date is displayed. Never call toLocaleDateString
 * directly — it uses device locale and produces inconsistent output.
 */
export const formatDate = (value, pattern = 'MMM d, yyyy') => {
  if (!value) return 'N/A';
  try {
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return 'N/A';
    return format(d, pattern);
  } catch {
    return 'N/A';
  }
};

export const formatDateTime = (value) => formatDate(value, 'MMM d, yyyy h:mm a');
export const formatTime = (value) => formatDate(value, 'h:mm a');
export const formatDateShort = (value) => formatDate(value, 'MMM d, yyyy');

export default formatDate;