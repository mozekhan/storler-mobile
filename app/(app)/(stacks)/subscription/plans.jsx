// app/(app)/(stacks)/subscription/plans.jsx
import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  Check,
  Minus,
  Crown,
  RotateCcw,
  Layers,
  LayoutGrid,
  Sparkles,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ArrowRight,
  Calendar,
  ShieldCheck,
  Tag,
} from 'lucide-react-native';
import { useSubscription } from '../../../../hooks/useSubscription';
import { usePurchase } from '../../../../hooks/usePurchase';
import SubscriptionService from '../../../../services/subscriptionService';
import { colors, spacing, radius, shadows } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Button from '../../../../components/ui/Button';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import { FriendlyErrorState } from '../../../../components/ui/ErrorStates';
import useUIStore from '../../../../stores/uiStore';

// Canonical feature keys aligned 1:1 with backend FEATURE_METADATA (never renders MongoDB metadata)
const CANONICAL_FEATURES = [
  { key: 'multiStore', label: 'Multi-Store Operations' },
  { key: 'warehouseManagement', label: 'Warehouse & Stock Release' },
  { key: 'advancedReports', label: 'Advanced Reports & BI' },
  { key: 'customPricing', label: 'Universal Pricing Engine' },
  { key: 'customProductFields', label: 'Custom Product Fields' },
  { key: 'aiProductStudio', label: 'AI Product Photo Studio' },
  { key: 'enterpriseDashboard', label: 'Enterprise Web Portal' },
  { key: 'productCatalogue', label: 'Branded Product Catalogues' },
  { key: 'cataloguePdfExport', label: 'Catalogue PDF Export' },
  { key: 'quotationManagement', label: 'Quotation Management' },
  { key: 'quotationPdfExport', label: 'Quotation PDF Export' },
  { key: 'customDocumentTemplates', label: 'Document Design Studio' },
  { key: 'dataExport', label: 'Full Business Data Export' },
  { key: 'barcodeConfiguration', label: 'Custom Barcode Configuration' },
  { key: 'apiAccess', label: 'API Access' },
];

const CORE_INCLUDED_BY_TIER = {
  FREE: [
    'Mobile POS & Sales Checkout',
    'Inventory & Stock Tracking',
    'Digital & Thermal Receipts',
    '30-Day Transaction History',
  ],
  BASIC: [
    'Everything in Free Plan',
    'Unlimited Customers & Categories',
    'Unlimited Transaction History',
    '1 Dedicated Warehouse Location',
  ],
};

const COMPARE_LIMIT_ROWS = [
  { key: 'businesses', label: 'Businesses' },
  { key: 'stores', label: 'Stores' },
  { key: 'products', label: 'Products' },
  { key: 'staff', label: 'Staff Members' },
  { key: 'customers', label: 'Customers' },
  { key: 'warehouses', label: 'Warehouses' },
  { key: 'transactionDays', label: 'Sales History', suffix: ' days' },
  { key: 'aiEnhancementsPerMonth', label: 'AI Photos / Month' },
  { key: 'cataloguesPerMonth', label: 'Catalogues / Month' },
  { key: 'quotationsPerMonth', label: 'Quotations / Month' },
];

const CARD_LIMIT_ITEMS = [
  { key: 'businesses', label: 'Businesses' },
  { key: 'stores', label: 'Stores' },
  { key: 'products', label: 'Products' },
  { key: 'staff', label: 'Staff' },
  { key: 'warehouses', label: 'Warehouses' },
  { key: 'aiEnhancementsPerMonth', label: 'AI Photos/mo' },
];

const SHORT_PLAN_TITLES = {
  FREE: 'Free',
  BASIC: 'Basic',
  PRO: 'Pro',
  ENTERPRISE: 'Enterprise',
};

const BILLING_PERIOD_DEFS = [
  { code: 'MONTHLY', label: 'Monthly', months: 1, defaultDiscount: 0, badge: 'Pay monthly' },
  { code: 'QUARTERLY', label: '3 Months', months: 3, defaultDiscount: 5, badge: 'Save 5%' },
  { code: 'SEMI_ANNUAL', label: '6 Months', months: 6, defaultDiscount: 10, badge: 'Save 10%' },
  { code: 'YEARLY', label: 'Yearly', months: 12, defaultDiscount: 15, badge: 'Save 15%' },
];

function formatLimit(val, suffix = '') {
  if (val === -1) return 'Unlimited';
  if (val === 0 || val == null) return '—';
  return `${Number(val).toLocaleString()}${suffix}`;
}

function getFeatureLabel(key, catalog) {
  if (catalog?.features?.[key]?.label) return catalog.features[key].label;
  const found = CANONICAL_FEATURES.find((f) => f.key === key);
  return found ? found.label : key;
}

function getShortPlanTitle(planObj) {
  const code = String(planObj?.code || '').toUpperCase();
  return SHORT_PLAN_TITLES[code] || planObj?.name || code;
}

function formatNGN(amount) {
  return `₦${Math.round(Number(amount) || 0).toLocaleString()}`;
}

function addMonthsLocal(startDate, months) {
  const start = new Date(startDate);
  const targetMonthIndex = start.getMonth() + months;
  const targetYear = start.getFullYear() + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  return new Date(targetYear, targetMonth, Math.min(start.getDate(), lastDay));
}

function buildBillingOptionsForPlan(planObj) {
  if (!planObj || String(planObj.code || '').toUpperCase() === 'FREE') return [];
  if (Array.isArray(planObj.billingOptions) && planObj.billingOptions.length === 4) {
    return planObj.billingOptions;
  }
  const baseNGN = Number(planObj.priceNGN ?? 0);
  const discounts = planObj.billingDiscounts || {};
  return BILLING_PERIOD_DEFS.map((def) => {
    const discountPercent =
      typeof discounts[def.code] === 'number' ? discounts[def.code] : def.defaultDiscount;
    const grossAmountNGN = Math.round(baseNGN * def.months);
    const totalAmountNGN = Math.round(baseNGN * def.months * (1 - discountPercent / 100));
    const discountAmountNGN = grossAmountNGN - totalAmountNGN;
    const equivalentMonthlyPriceNGN = Math.round(totalAmountNGN / def.months);
    return {
      billingPeriod: def.code,
      label: def.label,
      badge: discountPercent > 0 ? `Save ${discountPercent}%` : 'Pay monthly',
      months: def.months,
      discountPercent,
      baseMonthlyPriceNGN: baseNGN,
      grossAmountNGN,
      discountAmountNGN,
      totalAmountNGN,
      equivalentMonthlyPriceNGN,
    };
  });
}

/**
 * Strictly match a RevenueCat package to BOTH planCode and billingPeriod.
 * Never falls back to a different billing period so the user is never charged the wrong cycle.
 */
function findPackageForPlanAndPeriod(packages, planCode, billingPeriod) {
  const code = String(planCode || '').toLowerCase();
  const period = String(billingPeriod || 'MONTHLY').toUpperCase();

  const periodTokens = {
    MONTHLY: ['monthly', '1month', '1_month', 'p1m', 'month'],
    QUARTERLY: ['quarterly', 'quarter', '3months', '3_months', '3month', 'p3m'],
    SEMI_ANNUAL: ['semi_annual', 'semiannual', 'biannual', '6months', '6_months', '6month', 'p6m'],
    YEARLY: ['yearly', 'annual', '12months', '12_months', '12month', 'p1y'],
  };

  const tokens = periodTokens[period] || periodTokens.MONTHLY;

  return (packages || []).find((p) => {
    const prodId = String(p?.product?.identifier || '').toLowerCase();
    const pkgId = String(p?.identifier || '').toLowerCase();
    const combined = `${prodId} ${pkgId}`;
    if (!combined.includes(code)) return false;

    if (period === 'MONTHLY') {
      // Ensure it is NOT a 3m / 6m / 12m / yearly package
      const isLonger = /(quarterly|quarter|3month|3_month|semi_annual|semiannual|6month|6_month|yearly|annual|12month|12_month)/.test(
        combined,
      );
      if (isLonger) return false;
      return tokens.some((t) => combined.includes(t));
    }
    return tokens.some((t) => combined.includes(t));
  });
}

export default function PlansScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const highlightCode = params?.highlight ? String(params.highlight).toUpperCase() : null;
  const returnTo = params?.returnTo ? String(params.returnTo) : null;

  const {
    subscription: currentSub,
    plan: currentPlan,
    plans: storePlans,
    catalog,
    refresh: refreshSubscription,
  } = useSubscription();
  const {
    loading,
    error,
    plans: purchasePlans,
    packages,
    loadProducts,
    purchase,
    restore,
  } = usePurchase();
  const showToast = useUIStore((s) => s.showToast);

  const [purchasing, setPurchasing] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [compareMode, setCompareMode] = useState(params?.compare === '1');

  // 4-step selection state: 1 = Select Plan, 2 = Select Billing Period, 3 = Review Summary & Pay
  const [step, setStep] = useState(1);
  const [selectedPlanCode, setSelectedPlanCode] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('MONTHLY');
  const [quote, setQuote] = useState(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const plans = useMemo(
    () =>
      (purchasePlans?.length > 0 ? purchasePlans : storePlans || [])
        .slice()
        .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0)),
    [purchasePlans, storePlans],
  );

  const selectedPlanObj = useMemo(
    () => plans.find((p) => String(p.code || '').toUpperCase() === selectedPlanCode) || null,
    [plans, selectedPlanCode],
  );

  const selectedPlanOptions = useMemo(
    () => buildBillingOptionsForPlan(selectedPlanObj),
    [selectedPlanObj],
  );

  const selectedOption = useMemo(
    () =>
      selectedPlanOptions.find((o) => o.billingPeriod === selectedPeriod) ||
      selectedPlanOptions[0] ||
      null,
    [selectedPlanOptions, selectedPeriod],
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadProducts(), refreshSubscription()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSwitchToFree = () => {
    Alert.alert(
      'Switch to Free Plan?',
      'All of your existing stores, products, staff, customers, and sales records will remain safely preserved. Free plan limits (1 store, 30 products, 1 staff) will apply when creating new items, and Pro/Enterprise features will lock until you upgrade again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Switch to Free',
          style: 'destructive',
          onPress: async () => {
            setPurchasing('FREE');
            try {
              await SubscriptionService.switchToFreePlan();
              await refreshSubscription();
              showToast?.({
                type: 'success',
                message: 'Switched to Free plan. All existing data is preserved.',
              });
              if (returnTo) {
                router.replace(returnTo);
              } else {
                router.back();
              }
            } catch (err) {
              Alert.alert(
                'Unable to Switch Plan',
                err?.response?.data?.message ||
                  'Could not switch to the Free plan right now. Please try again.',
              );
            } finally {
              setPurchasing(null);
            }
          },
        },
      ],
    );
  };

  const handleSelectPlan = (planObj) => {
    const code = String(planObj?.code || '').toUpperCase();
    if (code === 'FREE') {
      if (code === currentPlan?.code) return;
      handleSwitchToFree();
      return;
    }
    setSelectedPlanCode(code);
    setSelectedPeriod('MONTHLY');
    setQuote(null);
    setCompareMode(false);
    setStep(2);
  };

  const handleContinueToReview = async () => {
    if (!selectedPlanObj || !selectedOption) return;
    setStep(3);
    setLoadingQuote(true);
    try {
      const serverQuote = await SubscriptionService.getQuote({
        planCode: selectedPlanObj.code,
        billingPeriod: selectedOption.billingPeriod,
        currency: 'NGN',
      });
      setQuote(serverQuote);
    } catch {
      // Fall back to exact local calculation matching backend rules
      const now = new Date();
      const expiry = addMonthsLocal(now, selectedOption.months);
      setQuote({
        planCode: selectedPlanObj.code,
        planName: selectedPlanObj.name,
        billingPeriod: selectedOption.billingPeriod,
        billingPeriodLabel: selectedOption.label,
        billingPeriodBadge: selectedOption.badge,
        billingPeriodMonths: selectedOption.months,
        currency: 'NGN',
        baseMonthlyPrice: selectedOption.baseMonthlyPriceNGN,
        grossAmount: selectedOption.grossAmountNGN,
        discountPercent: selectedOption.discountPercent,
        discountAmount: selectedOption.discountAmountNGN,
        totalAmount: selectedOption.totalAmountNGN,
        equivalentMonthlyPrice: selectedOption.equivalentMonthlyPriceNGN,
        startDate: now.toISOString(),
        expiryDate: expiry.toISOString(),
      });
    } finally {
      setLoadingQuote(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (!selectedPlanObj || !selectedOption || purchasing) return;
    const planCode = selectedPlanObj.code;
    const billingPeriod = selectedOption.billingPeriod;

    const pkg = findPackageForPlanAndPeriod(packages, planCode, billingPeriod);
    if (!pkg) {
      Alert.alert(
        'Store Billing Not Ready for This Period',
        `In-app checkout for ${getShortPlanTitle(selectedPlanObj)} (${selectedOption.label} — ${formatNGN(selectedOption.totalAmountNGN)}) is not yet published on this build. Please update from Google Play / App Store or contact Storler support for immediate activation.`,
      );
      return;
    }

    setPurchasing(`${planCode}_${billingPeriod}`);
    try {
      const result = await purchase(pkg.identifier, { planCode, billingPeriod });
      if (result.success) {
        await refreshSubscription();
        showToast?.({
          type: 'success',
          message: `Subscribed to ${getShortPlanTitle(selectedPlanObj)} (${selectedOption.label})!`,
        });
        if (returnTo) {
          router.replace(returnTo);
        } else {
          router.back();
        }
      } else if (!result.cancelled) {
        Alert.alert(
          'Payment Not Confirmed',
          result.error ||
            'We couldn’t confirm your payment. Your subscription has not been changed yet — you can safely retry.',
        );
      }
    } finally {
      setPurchasing(null);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    try {
      const res = await restore();
      if (res.success) {
        await refreshSubscription();
        showToast?.({ type: 'success', message: 'Purchases restored and subscription synced.' });
      } else {
        Alert.alert('Restore Purchases', res.error || 'No previous active purchases were found.');
      }
    } finally {
      setRestoring(false);
    }
  };

  const headerTitle =
    step === 2
      ? 'Select Billing Period'
      : step === 3
        ? 'Review Subscription'
        : 'Plans & Pricing';

  const handleHeaderBack = () => {
    if (step === 3) {
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(1);
      return;
    }
    router.back();
  };

  const renderStepper = () => (
    <View style={styles.stepperWrap}>
      {[
        { num: 1, label: 'Plan' },
        { num: 2, label: 'Billing Period' },
        { num: 3, label: 'Review & Pay' },
      ].map((item, idx) => {
        const isActive = step === item.num;
        const isDone = step > item.num;
        return (
          <React.Fragment key={item.num}>
            <TouchableOpacity
              disabled={item.num > step}
              onPress={() => {
                if (item.num < step) setStep(item.num);
              }}
              style={styles.stepItem}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.stepDot,
                  isActive && styles.stepDotActive,
                  isDone && styles.stepDotDone,
                ]}
              >
                {isDone ? (
                  <Check size={12} color="#FFFFFF" strokeWidth={3} />
                ) : (
                  <Text
                    style={[
                      styles.stepDotText,
                      (isActive || isDone) && styles.stepDotTextActive,
                    ]}
                  >
                    {item.num}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  isActive && styles.stepLabelActive,
                  isDone && styles.stepLabelDone,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
            {idx < 2 && (
              <View style={[styles.stepLine, step > item.num && styles.stepLineDone]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );

  const formatDate = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <Screen
      header={
        <ScreenHeader
          title={headerTitle}
          showBack
          onBack={handleHeaderBack}
          rightAction={
            step === 1 ? (
              <TouchableOpacity
                onPress={() => setCompareMode((v) => !v)}
                style={styles.compareToggle}
                activeOpacity={0.8}
              >
                {compareMode ? (
                  <LayoutGrid size={14} color="#5B4FE9" />
                ) : (
                  <Layers size={14} color="#5B4FE9" />
                )}
                <Text style={styles.compareToggleText}>
                  {compareMode ? 'Cards' : 'Compare'}
                </Text>
              </TouchableOpacity>
            ) : null
          }
        />
      }
    >
      {loading && plans.length === 0 ? (
        <StorlerLoader message="Loading subscription plans…" />
      ) : error && plans.length === 0 ? (
        <FriendlyErrorState
          title="Couldn’t Load Plans"
          message="We couldn’t fetch subscription plans right now. Check your connection and try again."
          onRetry={handleRefresh}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {/* Step Indicator for multi-step flow */}
          {!compareMode && renderStepper()}

          {/* STEP 2: SELECT BILLING PERIOD */}
          {step === 2 && selectedPlanObj ? (
            <View>
              <View style={styles.selectedPlanBanner}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.selectedPlanBannerLabel}>SELECTED PLAN</Text>
                  <Text style={styles.selectedPlanBannerName}>
                    {selectedPlanObj.name || getShortPlanTitle(selectedPlanObj)}
                  </Text>
                  <Text style={styles.selectedPlanBannerMeta}>
                    Standard monthly rate: {formatNGN(selectedPlanObj.priceNGN)}/month
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.changePlanChip}
                  onPress={() => setStep(1)}
                  activeOpacity={0.8}
                >
                  <ArrowLeft size={13} color="#5B4FE9" />
                  <Text style={styles.changePlanChipText}>Change</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.stepHeading}>Choose Your Billing Period</Text>
              <Text style={styles.stepSubheading}>
                Save up to 15% when you pay for 3, 6, or 12 months upfront. All plan features remain identical.
              </Text>

              {selectedPlanOptions.map((opt) => {
                const isSelected = selectedPeriod === opt.billingPeriod;
                const isBestValue = opt.billingPeriod === 'YEARLY';
                const hasDiscount = opt.discountPercent > 0;

                return (
                  <TouchableOpacity
                    key={opt.billingPeriod}
                    onPress={() => setSelectedPeriod(opt.billingPeriod)}
                    activeOpacity={0.85}
                    style={[
                      styles.periodCard,
                      isSelected && styles.periodCardSelected,
                    ]}
                  >
                    <View style={styles.periodCardTop}>
                      <View style={styles.periodRadioRow}>
                        <View
                          style={[
                            styles.radioOuter,
                            isSelected && styles.radioOuterSelected,
                          ]}
                        >
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                        <View>
                          <Text style={styles.periodTitle}>{opt.label}</Text>
                          <Text style={styles.periodSubLabel}>
                            {opt.months === 1
                              ? 'Billed every month'
                              : `Billed once for ${opt.months} months`}
                          </Text>
                        </View>
                      </View>

                      <View
                        style={[
                          styles.periodBadge,
                          hasDiscount ? styles.periodBadgeSave : styles.periodBadgeNeutral,
                          isBestValue && styles.periodBadgeBest,
                        ]}
                      >
                        {hasDiscount && <Tag size={10} color={isBestValue ? '#FFFFFF' : '#065F46'} />}
                        <Text
                          style={[
                            styles.periodBadgeText,
                            hasDiscount && styles.periodBadgeTextSave,
                            isBestValue && styles.periodBadgeTextBest,
                          ]}
                        >
                          {opt.badge}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.periodPriceBlock}>
                      <View style={styles.periodTotalRow}>
                        <Text style={styles.periodTotalAmount}>
                          {formatNGN(opt.totalAmountNGN)}
                        </Text>
                        <Text style={styles.periodTotalLabel}>
                          {opt.months === 1 ? ' / month' : ' total'}
                        </Text>
                        {hasDiscount && (
                          <Text style={styles.periodStrike}>
                            {formatNGN(opt.grossAmountNGN)}
                          </Text>
                        )}
                      </View>

                      <View style={styles.periodEquivRow}>
                        <Text style={styles.periodEquivText}>
                          Equivalent to {formatNGN(opt.equivalentMonthlyPriceNGN)}/month
                        </Text>
                        {hasDiscount && (
                          <Text style={styles.periodSavingsText}>
                            You save {formatNGN(opt.discountAmountNGN)}
                          </Text>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}

              <Button
                variant="primary"
                fullWidth
                onPress={handleContinueToReview}
                style={{ marginTop: spacing[3] }}
              >
                Review Subscription Summary
              </Button>
            </View>
          ) : step === 3 && selectedPlanObj && selectedOption ? (
            /* STEP 3 & 4: REVIEW SUBSCRIPTION SUMMARY & PROCEED TO PAYMENT */
            <View>
              <Text style={styles.stepHeading}>Review Your Subscription</Text>
              <Text style={styles.stepSubheading}>
                Confirm your selected plan, billing period, and total payable amount before proceeding to payment.
              </Text>

              {loadingQuote && !quote ? (
                <View style={styles.quoteLoaderBox}>
                  <ActivityIndicator size="small" color="#5B4FE9" />
                  <Text style={styles.quoteLoaderText}>Calculating authoritative total…</Text>
                </View>
              ) : (
                <View style={styles.summaryCard}>
                  <View style={styles.summaryHeader}>
                    <View>
                      <Text style={styles.summaryPlanLabel}>SUBSCRIPTION PLAN</Text>
                      <Text style={styles.summaryPlanTitle}>
                        {quote?.planName || selectedPlanObj.name}
                      </Text>
                    </View>
                    <View style={styles.summaryPeriodPill}>
                      <Text style={styles.summaryPeriodPillText}>
                        {quote?.billingPeriodLabel || selectedOption.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryRowLabel}>Standard Monthly Price</Text>
                    <Text style={styles.summaryRowVal}>
                      {formatNGN(quote?.baseMonthlyPrice ?? selectedOption.baseMonthlyPriceNGN)}/month
                    </Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryRowLabel}>Billing Duration</Text>
                    <Text style={styles.summaryRowVal}>
                      {quote?.billingPeriodMonths ?? selectedOption.months}{' '}
                      {(quote?.billingPeriodMonths ?? selectedOption.months) === 1 ? 'Month' : 'Months'}
                    </Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryRowLabel}>Subtotal</Text>
                    <Text style={styles.summaryRowVal}>
                      {formatNGN(quote?.grossAmount ?? selectedOption.grossAmountNGN)}
                    </Text>
                  </View>

                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryRowLabel}>Billing-Period Discount</Text>
                    <Text
                      style={[
                        styles.summaryRowVal,
                        (quote?.discountPercent ?? selectedOption.discountPercent) > 0 && {
                          color: '#059669',
                          fontWeight: '800',
                        },
                      ]}
                    >
                      {(quote?.discountPercent ?? selectedOption.discountPercent) > 0
                        ? `-${quote?.discountPercent ?? selectedOption.discountPercent}% (-${formatNGN(
                            quote?.discountAmount ?? selectedOption.discountAmountNGN,
                          )})`
                        : '0% (₦0)'}
                    </Text>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryTotalRow}>
                    <View>
                      <Text style={styles.summaryTotalLabel}>Total Amount Payable</Text>
                      <Text style={styles.summaryEquivSub}>
                        Equivalent to{' '}
                        {formatNGN(
                          quote?.equivalentMonthlyPrice ?? selectedOption.equivalentMonthlyPriceNGN,
                        )}
                        /month
                      </Text>
                    </View>
                    <Text style={styles.summaryTotalValue}>
                      {formatNGN(quote?.totalAmount ?? selectedOption.totalAmountNGN)}
                    </Text>
                  </View>

                  <View style={styles.summaryDatesBox}>
                    <View style={styles.summaryDateItem}>
                      <Calendar size={14} color="#5B4FE9" />
                      <Text style={styles.summaryDateText}>
                        Starts: {formatDate(quote?.startDate || new Date().toISOString())}
                      </Text>
                    </View>
                    <View style={styles.summaryDateItem}>
                      <Clock size={14} color="#059669" />
                      <Text style={styles.summaryDateText}>
                        Renews / Expires:{' '}
                        {formatDate(
                          quote?.expiryDate ||
                            addMonthsLocal(new Date(), selectedOption.months).toISOString(),
                        )}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              <View style={styles.securityNote}>
                <ShieldCheck size={16} color="#059669" />
                <Text style={styles.securityNoteText}>
                  You will be charged exactly{' '}
                  {formatNGN(quote?.totalAmount ?? selectedOption.totalAmountNGN)} for{' '}
                  {getShortPlanTitle(selectedPlanObj)} ({selectedOption.label}). All features of{' '}
                  {getShortPlanTitle(selectedPlanObj)} unlock immediately after payment.
                </Text>
              </View>

              <Button
                variant="primary"
                fullWidth
                loading={Boolean(purchasing)}
                disabled={loadingQuote || Boolean(purchasing)}
                onPress={handleProceedToPayment}
                style={{ marginTop: spacing[4] }}
              >
                {`Proceed to Payment — ${formatNGN(
                  quote?.totalAmount ?? selectedOption.totalAmountNGN,
                )}`}
              </Button>

              <View style={styles.summaryBackRow}>
                <TouchableOpacity
                  style={styles.summaryBackBtn}
                  onPress={() => setStep(2)}
                  disabled={Boolean(purchasing)}
                >
                  <ArrowLeft size={14} color="#5B4FE9" />
                  <Text style={styles.summaryBackBtnText}>Change Period</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.summaryBackBtn}
                  onPress={() => setStep(1)}
                  disabled={Boolean(purchasing)}
                >
                  <Text style={styles.summaryBackBtnText}>Change Plan</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* STEP 1: SELECT PLAN OR COMPARE PLANS */
            <>
              {/* Segmented View Switcher */}
              <View style={styles.segmentWrap}>
                <TouchableOpacity
                  style={[styles.segmentBtn, !compareMode && styles.segmentBtnActive]}
                  onPress={() => setCompareMode(false)}
                  activeOpacity={0.85}
                >
                  <LayoutGrid size={14} color={!compareMode ? '#FFFFFF' : colors.gray[600]} />
                  <Text style={[styles.segmentText, !compareMode && styles.segmentTextActive]}>
                    Plan Cards
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.segmentBtn, compareMode && styles.segmentBtnActive]}
                  onPress={() => setCompareMode(true)}
                  activeOpacity={0.85}
                >
                  <Layers size={14} color={compareMode ? '#FFFFFF' : colors.gray[600]} />
                  <Text style={[styles.segmentText, compareMode && styles.segmentTextActive]}>
                    Compare Plans
                  </Text>
                </TouchableOpacity>
              </View>

              {compareMode && plans.length > 0 ? (
                <View style={styles.compareCard}>
                  <View style={styles.compareHeaderBox}>
                    <Text style={styles.compareTitle}>Side-by-Side Comparison</Text>
                    <Text style={styles.compareSubtitle}>
                      Swipe horizontally to compare limits and included features across every plan.
                    </Text>
                  </View>

                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View>
                      <View style={[styles.tableRow, styles.tableHeader]}>
                        <View style={styles.cellLabelWrap}>
                          <Text style={styles.headerLabelText}>Plan Details</Text>
                        </View>
                        {plans.map((p) => {
                          const isCurr = p.code === currentPlan?.code;
                          const isRec = highlightCode
                            ? p.code === highlightCode
                            : p.code === 'PRO';
                          return (
                            <View
                              key={p.code}
                              style={[
                                styles.cellCol,
                                isCurr && styles.colCurrentHeader,
                                !isCurr && isRec && styles.colRecHeader,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.headerPlanTitle,
                                  isCurr && { color: '#5B4FE9' },
                                  !isCurr && isRec && { color: '#047857' },
                                ]}
                              >
                                {getShortPlanTitle(p)}
                              </Text>
                              {isCurr ? (
                                <Text style={styles.colTagCurrent}>Current</Text>
                              ) : isRec ? (
                                <Text style={styles.colTagRec}>Popular</Text>
                              ) : null}
                            </View>
                          );
                        })}
                      </View>

                      <View style={[styles.tableRow, styles.priceCompareRow]}>
                        <View style={styles.cellLabelWrap}>
                          <Text style={styles.cellLabelBold}>Monthly Rate</Text>
                        </View>
                        {plans.map((p) => {
                          const priceNum = Number(p.priceNGN ?? 0);
                          return (
                            <View key={p.code} style={styles.cellCol}>
                              <Text style={styles.comparePriceVal}>
                                {priceNum === 0 ? 'Free' : `₦${priceNum.toLocaleString()}`}
                              </Text>
                              {priceNum > 0 && (
                                <Text style={styles.compareTrialText}>Up to 15% off</Text>
                              )}
                            </View>
                          );
                        })}
                      </View>

                      <View style={styles.tableSectionBar}>
                        <Text style={styles.tableSectionText}>LIMITS & CAPACITY</Text>
                      </View>

                      {COMPARE_LIMIT_ROWS.map((row, idx) => (
                        <View
                          key={row.key}
                          style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                        >
                          <View style={styles.cellLabelWrap}>
                            <Text style={styles.cellLabel}>{row.label}</Text>
                          </View>
                          {plans.map((p) => {
                            const raw = p.limits?.[row.key];
                            const formatted = formatLimit(raw, row.suffix || '');
                            const isUnlimited = raw === -1;
                            return (
                              <View key={p.code} style={styles.cellCol}>
                                <Text
                                  style={[
                                    styles.cellValText,
                                    isUnlimited && styles.cellUnlimitedText,
                                    formatted === '—' && styles.cellMutedText,
                                  ]}
                                >
                                  {formatted}
                                </Text>
                              </View>
                            );
                          })}
                        </View>
                      ))}

                      <View style={styles.tableSectionBar}>
                        <Text style={styles.tableSectionText}>FEATURES & CAPABILITIES</Text>
                      </View>

                      {CANONICAL_FEATURES.map((feat, idx) => (
                        <View
                          key={feat.key}
                          style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                        >
                          <View style={styles.cellLabelWrap}>
                            <Text style={styles.cellLabel}>
                              {getFeatureLabel(feat.key, catalog)}
                            </Text>
                          </View>
                          {plans.map((p) => {
                            const enabled = p.features?.[feat.key] === true;
                            return (
                              <View key={p.code} style={styles.cellCol}>
                                {enabled ? (
                                  <View style={styles.checkBadge}>
                                    <Check size={13} color="#059669" strokeWidth={2.8} />
                                  </View>
                                ) : (
                                  <Minus size={14} color={colors.gray[300]} />
                                )}
                              </View>
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              ) : (
                plans.map((p) => {
                  const code = String(p.code || '').toUpperCase();
                  const isCurrent = code === currentPlan?.code;
                  const isHighlighted = highlightCode
                    ? code === highlightCode
                    : Boolean(p.isHighlighted || code === 'PRO');
                  const isEnterprise = code === 'ENTERPRISE';
                  const priceNum = Number(p.priceNGN ?? 0);
                  const isPaid = code !== 'FREE' && priceNum > 0;

                  const enabledFeatures = CANONICAL_FEATURES.filter(
                    (f) => p.features?.[f.key] === true,
                  );
                  const coreHighlights = CORE_INCLUDED_BY_TIER[code] || [];

                  const limitChips = CARD_LIMIT_ITEMS.filter((item) => {
                    if (item.key === 'aiEnhancementsPerMonth') {
                      return Number(p.limits?.[item.key] ?? 0) !== 0;
                    }
                    if (item.key === 'warehouses') {
                      return Number(p.limits?.[item.key] ?? 0) !== 0;
                    }
                    return true;
                  });

                  return (
                    <View
                      key={code}
                      style={[
                        styles.planCard,
                        isHighlighted && !isCurrent && styles.planCardHighlighted,
                        isCurrent && styles.planCardCurrent,
                        isEnterprise && !isCurrent && styles.planCardEnterprise,
                      ]}
                    >
                      <View style={styles.headerRow}>
                        <View style={{ flex: 1 }}>
                          <View style={styles.badgeStrip}>
                            <View
                              style={[
                                styles.tierPill,
                                isEnterprise && styles.tierPillEnterprise,
                                isHighlighted && !isEnterprise && styles.tierPillPro,
                              ]}
                            >
                              {isEnterprise && <Crown size={11} color="#B45309" />}
                              <Text
                                style={[
                                  styles.tierPillText,
                                  isEnterprise && styles.tierPillTextEnterprise,
                                  isHighlighted && !isEnterprise && styles.tierPillTextPro,
                                ]}
                              >
                                {getShortPlanTitle(p).toUpperCase()}
                              </Text>
                            </View>

                            {isHighlighted && !isCurrent && (
                              <View style={styles.recommendedPill}>
                                <Sparkles size={10} color="#065F46" />
                                <Text style={styles.recommendedPillText}>Most Popular</Text>
                              </View>
                            )}

                            {Number(p.trialDays) > 0 && !isCurrent && (
                              <View style={styles.trialPill}>
                                <Clock size={10} color="#5B4FE9" />
                                <Text style={styles.trialPillText}>
                                  {p.trialDays}-day free trial
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.planName}>{p.name || getShortPlanTitle(p)}</Text>
                        </View>

                        {isCurrent && (
                          <View style={styles.currentBadge}>
                            <CheckCircle2 size={12} color="#5B4FE9" />
                            <Text style={styles.currentBadgeText}>Active</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.priceRow}>
                        <Text style={styles.price}>
                          {priceNum === 0 ? 'Free' : formatNGN(priceNum)}
                        </Text>
                        {isPaid && <Text style={styles.interval}>/ month</Text>}
                      </View>

                      {isPaid && (
                        <Text style={styles.discountHint}>
                          Save 5% (3 mo), 10% (6 mo), or 15% (Yearly) on the next step
                        </Text>
                      )}

                      {p.description ? (
                        <Text style={styles.description}>{p.description}</Text>
                      ) : null}

                      <View style={styles.limitsSection}>
                        <Text style={styles.subSectionLabel}>PLAN LIMITS</Text>
                        <View style={styles.limitsGrid}>
                          {limitChips.map((r) => {
                            const raw = p.limits?.[r.key];
                            const isUnlimited = raw === -1;
                            return (
                              <View key={r.key} style={styles.limitChip}>
                                <Text
                                  style={[
                                    styles.limitChipVal,
                                    isUnlimited && { color: '#059669' },
                                  ]}
                                >
                                  {formatLimit(raw)}
                                </Text>
                                <Text style={styles.limitChipLbl}>{r.label}</Text>
                              </View>
                            );
                          })}
                        </View>
                      </View>

                      <View style={styles.featuresSection}>
                        <Text style={styles.subSectionLabel}>INCLUDED FEATURES</Text>
                        <View style={styles.features}>
                          {coreHighlights.map((text, i) => (
                            <View key={`core-${i}`} style={styles.featureRow}>
                              <View style={styles.checkCircle}>
                                <Check size={12} color="#059669" strokeWidth={2.8} />
                              </View>
                              <Text style={styles.featureText}>{text}</Text>
                            </View>
                          ))}

                          {enabledFeatures.map((feat) => (
                            <View key={feat.key} style={styles.featureRow}>
                              <View style={styles.checkCircle}>
                                <Check size={12} color="#059669" strokeWidth={2.8} />
                              </View>
                              <Text style={styles.featureText}>
                                {getFeatureLabel(feat.key, catalog)}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </View>

                      {isCurrent && !isPaid ? (
                        <View style={styles.currentPlanFooter}>
                          <CheckCircle2 size={15} color="#5B4FE9" />
                          <Text style={styles.currentPlanFooterText}>
                            Your Current Active Plan
                          </Text>
                        </View>
                      ) : isCurrent && isPaid ? (
                        <View style={{ marginTop: spacing[4], gap: 8 }}>
                          <View style={[styles.currentPlanFooter, { marginTop: 0 }]}>
                            <CheckCircle2 size={15} color="#5B4FE9" />
                            <Text style={styles.currentPlanFooterText}>
                              Active Plan ({currentSub?.billingPeriodLabel || 'Monthly'})
                            </Text>
                          </View>
                          <Button
                            variant="outline"
                            fullWidth
                            onPress={() => handleSelectPlan(p)}
                          >
                            Change Billing Period
                          </Button>
                        </View>
                      ) : (
                        <Button
                          variant={isHighlighted || isEnterprise ? 'primary' : 'outline'}
                          fullWidth
                          loading={purchasing === code}
                          onPress={() => handleSelectPlan(p)}
                          style={{ marginTop: spacing[4] }}
                        >
                          {priceNum === 0
                            ? `Switch to ${getShortPlanTitle(p)}`
                            : `Select ${getShortPlanTitle(p)} Plan`}
                        </Button>
                      )}
                    </View>
                  );
                })
              )}

              <TouchableOpacity
                style={styles.restoreBtn}
                onPress={handleRestore}
                disabled={restoring}
              >
                <RotateCcw size={14} color={colors.gray[600]} />
                <Text style={styles.restoreText}>
                  {restoring ? 'Restoring Purchases…' : 'Restore Previous Purchases'}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  compareToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  compareToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5B4FE9',
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.gray[300],
  },
  stepDotActive: {
    backgroundColor: '#5B4FE9',
    borderColor: '#5B4FE9',
  },
  stepDotDone: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  stepDotText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.gray[500],
  },
  stepDotTextActive: {
    color: colors.white,
  },
  stepLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.gray[500],
  },
  stepLabelActive: {
    color: '#5B4FE9',
    fontWeight: '800',
  },
  stepLabelDone: {
    color: '#059669',
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.gray[200],
    marginHorizontal: 6,
  },
  stepLineDone: {
    backgroundColor: '#059669',
  },
  selectedPlanBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    borderRadius: radius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: '#C7D2FE',
    marginBottom: spacing[4],
  },
  selectedPlanBannerLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#5B4FE9',
    letterSpacing: 0.7,
  },
  selectedPlanBannerName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.gray[900],
    marginTop: 2,
  },
  selectedPlanBannerMeta: {
    fontSize: 12.5,
    color: colors.gray[600],
    marginTop: 2,
  },
  changePlanChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  changePlanChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5B4FE9',
  },
  stepHeading: {
    fontSize: 19,
    fontWeight: '900',
    color: colors.gray[900],
  },
  stepSubheading: {
    fontSize: 13,
    color: colors.gray[600],
    marginTop: 4,
    marginBottom: spacing[4],
    lineHeight: 19,
  },
  periodCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1.5,
    borderColor: colors.gray[200],
    ...shadows.sm,
  },
  periodCardSelected: {
    borderColor: '#5B4FE9',
    backgroundColor: '#F8F9FF',
  },
  periodCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  periodRadioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.gray[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#5B4FE9',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#5B4FE9',
  },
  periodTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.gray[900],
  },
  periodSubLabel: {
    fontSize: 12,
    color: colors.gray[500],
    marginTop: 1,
  },
  periodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  periodBadgeNeutral: {
    backgroundColor: colors.gray[100],
  },
  periodBadgeSave: {
    backgroundColor: '#D1FAE5',
  },
  periodBadgeBest: {
    backgroundColor: '#059669',
  },
  periodBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.gray[700],
  },
  periodBadgeTextSave: {
    color: '#065F46',
  },
  periodBadgeTextBest: {
    color: '#FFFFFF',
  },
  periodPriceBlock: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  periodTotalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  periodTotalAmount: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.gray[900],
  },
  periodTotalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray[500],
  },
  periodStrike: {
    fontSize: 13,
    color: colors.gray[400],
    textDecorationLine: 'line-through',
    marginLeft: 8,
  },
  periodEquivRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  periodEquivText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.gray[600],
  },
  periodSavingsText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#059669',
  },
  quoteLoaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[6],
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  quoteLoaderText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.gray[600],
  },
  summaryCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    borderWidth: 1,
    borderColor: colors.gray[200],
    ...shadows.sm,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  summaryPlanLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.gray[400],
    letterSpacing: 0.8,
  },
  summaryPlanTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.gray[900],
    marginTop: 2,
  },
  summaryPeriodPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  summaryPeriodPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#5B4FE9',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.gray[100],
    marginVertical: 14,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  summaryRowLabel: {
    fontSize: 13.5,
    color: colors.gray[600],
    fontWeight: '500',
  },
  summaryRowVal: {
    fontSize: 13.5,
    color: colors.gray[900],
    fontWeight: '700',
  },
  summaryTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.gray[900],
  },
  summaryEquivSub: {
    fontSize: 12,
    color: colors.gray[500],
    marginTop: 2,
  },
  summaryTotalValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#5B4FE9',
  },
  summaryDatesBox: {
    marginTop: 16,
    padding: 12,
    backgroundColor: colors.gray[50],
    borderRadius: radius.lg,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  summaryDateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  summaryDateText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.gray[700],
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: spacing[3],
    backgroundColor: '#ECFDF5',
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  securityNoteText: {
    flex: 1,
    fontSize: 12,
    color: '#065F46',
    lineHeight: 17,
  },
  summaryBackRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: spacing[4],
  },
  summaryBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  summaryBackBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#5B4FE9',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.gray[100],
    borderRadius: radius.lg,
    padding: 4,
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  segmentBtnActive: {
    backgroundColor: '#5B4FE9',
    ...shadows.sm,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.gray[600],
  },
  segmentTextActive: {
    color: colors.white,
  },
  planCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.gray[200],
    ...shadows.sm,
  },
  planCardHighlighted: {
    borderColor: '#10B981',
    borderWidth: 1.5,
  },
  planCardEnterprise: {
    borderColor: '#F59E0B',
    borderWidth: 1.5,
  },
  planCardCurrent: {
    borderColor: '#5B4FE9',
    borderWidth: 2,
    backgroundColor: '#FCFCFF',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  badgeStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.gray[100],
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tierPillPro: {
    backgroundColor: '#ECFDF5',
  },
  tierPillEnterprise: {
    backgroundColor: '#FEF3C7',
  },
  tierPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.gray[700],
    letterSpacing: 0.6,
  },
  tierPillTextPro: { color: '#047857' },
  tierPillTextEnterprise: { color: '#B45309' },
  recommendedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  recommendedPillText: { fontSize: 10, fontWeight: '800', color: '#065F46' },
  trialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  trialPillText: { fontSize: 10, fontWeight: '700', color: '#5B4FE9' },
  planName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.gray[900],
    marginTop: 8,
  },
  currentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  currentBadgeText: { fontSize: 11, fontWeight: '800', color: '#5B4FE9' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 10 },
  price: { fontSize: 30, fontWeight: '900', color: colors.gray[900], letterSpacing: -0.5 },
  interval: { fontSize: 13.5, fontWeight: '600', color: colors.gray[500], marginLeft: 5 },
  discountHint: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
    marginTop: 3,
  },
  description: { fontSize: 13, color: colors.gray[600], marginTop: 6, lineHeight: 19 },
  limitsSection: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  subSectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.gray[400],
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  limitsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  limitChip: {
    backgroundColor: colors.gray[50],
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.gray[200],
    minWidth: '30%',
    flexGrow: 1,
  },
  limitChipVal: { fontSize: 13.5, fontWeight: '800', color: colors.gray[900] },
  limitChipLbl: { fontSize: 11, color: colors.gray[500], marginTop: 1 },
  featuresSection: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  features: { gap: 8 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { fontSize: 13.5, color: colors.gray[800], fontWeight: '500', flex: 1 },
  currentPlanFooter: {
    marginTop: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EEF2FF',
    paddingVertical: 11,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  currentPlanFooterText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#5B4FE9',
  },
  compareCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.gray[200],
    overflow: 'hidden',
    ...shadows.sm,
  },
  compareHeaderBox: {
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  compareTitle: { fontSize: 16, fontWeight: '800', color: colors.gray[900] },
  compareSubtitle: { fontSize: 12, color: colors.gray[500], marginTop: 3 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  tableRowAlt: {
    backgroundColor: '#FAFAFC',
  },
  tableHeader: {
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[200],
    paddingVertical: 12,
  },
  priceCompareRow: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
  },
  tableSectionBar: {
    backgroundColor: '#EEF2FF',
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  tableSectionText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#4338CA',
    letterSpacing: 0.8,
  },
  cellLabelWrap: {
    width: 150,
    paddingRight: 10,
  },
  headerLabelText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.gray[700],
  },
  cellLabel: {
    fontSize: 12.5,
    color: colors.gray[700],
    fontWeight: '500',
  },
  cellLabelBold: {
    fontSize: 12.5,
    color: colors.gray[900],
    fontWeight: '700',
  },
  cellCol: {
    width: 92,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  colCurrentHeader: {
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
    paddingVertical: 4,
  },
  colRecHeader: {
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
    paddingVertical: 4,
  },
  headerPlanTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: colors.gray[900],
  },
  colTagCurrent: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#5B4FE9',
    marginTop: 1,
  },
  colTagRec: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#059669',
    marginTop: 1,
  },
  comparePriceVal: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#5B4FE9',
  },
  compareTrialText: {
    fontSize: 10,
    color: colors.gray[500],
    marginTop: 2,
  },
  cellValText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray[800],
    textAlign: 'center',
  },
  cellUnlimitedText: {
    color: '#059669',
    fontWeight: '800',
  },
  cellMutedText: {
    color: colors.gray[400],
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  restoreText: { fontSize: 13, fontWeight: '600', color: colors.gray[600] },
});
