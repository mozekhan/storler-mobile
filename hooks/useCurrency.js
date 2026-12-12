// hooks/useCurrency.js
import { useMemo, useCallback } from 'react';
import { useAuth } from './useAuth';
import { usePricingStore } from '../stores/pricingStore';

/**
 * Currency formatting hook.
 * Precedence: pricingSettings.currency > activeBusiness.currency > currentStore.currency > user store currency > 'NGN'.
 * Supports optional overrideCurrency per call so historical transactions/receipts always render in their original currency.
 */
export const useCurrency = () => {
  const { currentStore, user, activeBusiness } = useAuth();
  const pricingCurrency = usePricingStore((s) => s.settings?.currency);

  const currency =
    pricingCurrency ||
    activeBusiness?.currency ||
    currentStore?.currency ||
    user?.currentStoreId?.currency ||
    user?.storeId?.currency ||
    'NGN';

  const makeFormatter = useCallback((curr) => {
    const code = String(curr || 'NGN').toUpperCase();
    try {
      return new Intl.NumberFormat(code === 'NGN' ? 'en-NG' : 'en-US', {
        style: 'currency',
        currency: code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    } catch {
      return {
        format: (n) => `${code} ${Number(n || 0).toFixed(2)}`,
      };
    }
  }, []);

  const formatter = useMemo(() => makeFormatter(currency), [currency, makeFormatter]);

  const format = useCallback(
    (amount, overrideCurrency = null) => {
      const val = amount === undefined || amount === null || Number.isNaN(Number(amount)) ? 0 : Number(amount);
      if (overrideCurrency && String(overrideCurrency).toUpperCase() !== String(currency).toUpperCase()) {
        return makeFormatter(overrideCurrency).format(val);
      }
      return formatter.format(val);
    },
    [formatter, currency, makeFormatter],
  );

  return { format, currency, formatter };
};

export default useCurrency;
