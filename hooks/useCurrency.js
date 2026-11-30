// hooks/useCurrency.js
import { useMemo } from 'react';
import { useAuth } from './useAuth';

/**
 * Currency formatting hook. Reads currency from the user's active store
 * so all amounts render in that store's configured currency, not hardcoded NGN.
 *
 * Usage:
 *   const { format, currency } = useCurrency();
 *   <Text>{format(item.totalAmount)}</Text>
 */
export const useCurrency = () => {
  const { currentStore, user } = useAuth();

  const currency =
    currentStore?.currency ||
    user?.currentStoreId?.currency ||
    user?.storeId?.currency ||
    'NGN';

  const formatter = useMemo(
    () =>
      new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    [currency],
  );

  const format = (amount) => {
    if (amount === undefined || amount === null || Number.isNaN(Number(amount))) {
      return formatter.format(0);
    }
    return formatter.format(Number(amount));
  };

  return { format, currency, formatter };
};

export default useCurrency;