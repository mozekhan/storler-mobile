import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import {
  LayoutDashboard,
  HeartPulse,
  BarChart3,
  FileSpreadsheet,
  Wallet,
  Scale,
  Receipt,
  Package,
  ShoppingBag,
  Users,
  UserCheck,
  Store,
  Truck,
  CreditCard,
  Clock,
  RotateCcw,
  Landmark,
  Target,
  Activity,
  ShieldAlert,
  TrendingUp,
  Sparkles,
  ChevronRight,
} from 'lucide-react-native';
import { colors, spacing, typography, radius, shadows } from '../../../../constants/tokens';
import { Permissions } from '../../../../constants/roles';
import useRole from '../../../../hooks/useRole';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';

const BI_MODULES = [
  {
    key: 'overview',
    title: 'Executive Overview',
    description: 'KPIs, net profit, margins, cash flow & branch snapshot',
    icon: LayoutDashboard,
    color: colors.primary,
    bg: colors.primarySoft,
    perms: [Permissions.REPORT_BUSINESS_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'business-health',
    title: 'Business Health',
    description: 'Measurable financial, sales, cash & stock health scores',
    icon: HeartPulse,
    color: '#EC4899',
    bg: '#FCE7F3',
    perms: [Permissions.REPORT_BUSINESS_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'ai-assistant',
    route: '/reports/ai-assistant',
    title: 'AI Business Adviser',
    description: 'Ask business questions, automated insights & recommendations',
    icon: Sparkles,
    color: '#7C3AED',
    bg: '#EDE9FE',
    perms: [Permissions.REPORT_AI_READ, Permissions.REPORT_BUSINESS_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'sales/summary',
    title: 'Sales Analytics',
    description: 'Gross/net sales, trends, payment mix & top items',
    icon: BarChart3,
    color: colors.primary,
    bg: colors.primarySoft,
    perms: [Permissions.REPORT_SALES_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'financial/profit-loss',
    title: 'Profit & Loss Statement',
    description: 'Revenue, COGS, gross margin, operating expenses & net profit',
    icon: FileSpreadsheet,
    color: colors.success,
    bg: colors.successSoft,
    perms: [Permissions.REPORT_FINANCIAL_READ, Permissions.REPORT_PROFIT_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'financial/cash-flow',
    title: 'Cash Flow Statement',
    description: 'Operating, investing & financing cash inflows/outflows',
    icon: Wallet,
    color: '#059669',
    bg: '#D1FAE5',
    perms: [Permissions.REPORT_FINANCIAL_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'financial/balance-sheet',
    title: 'Balance Sheet',
    description: 'Assets, liabilities, equity & general ledger balance check',
    icon: Scale,
    color: '#0284C7',
    bg: '#E0F2FE',
    perms: [Permissions.REPORT_FINANCIAL_READ, Permissions.ACCOUNTING_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'financial/expenses',
    title: 'Expense Analytics',
    description: 'Category breakdown, expense-to-revenue ratio & anomalies',
    icon: Receipt,
    color: colors.error,
    bg: '#FEE2E2',
    perms: [Permissions.REPORT_FINANCIAL_READ, Permissions.EXPENSE_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'inventory/summary',
    title: 'Inventory & Reorder',
    description: 'Stock valuation, turnover, ageing & reorder alerts',
    icon: Package,
    color: colors.warning,
    bg: colors.warningSoft,
    perms: [Permissions.REPORT_INVENTORY_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'products/performance',
    title: 'Products & ABC/XYZ',
    description: 'Best/worst sellers, profitability & negative-margin alerts',
    icon: ShoppingBag,
    color: '#2563EB',
    bg: '#DBEAFE',
    perms: [Permissions.REPORT_PRODUCT_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'customers/summary',
    title: 'Customer Intelligence',
    description: 'Retention, CLV, segments & overdue customers',
    icon: Users,
    color: '#0D9488',
    bg: '#CCFBF1',
    perms: [Permissions.REPORT_CUSTOMER_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'employees/performance',
    title: 'Employee Performance',
    description: 'Sales per staff, profit contribution & accountability',
    icon: UserCheck,
    color: '#4F46E5',
    bg: '#E0E7FF',
    perms: [Permissions.REPORT_EMPLOYEE_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'stores/comparison',
    title: 'Branch Comparison',
    description: 'Store revenue, net profit, stock & receivables side-by-side',
    icon: Store,
    color: '#9333EA',
    bg: '#F3E8FF',
    perms: [Permissions.REPORT_STORE_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'purchases/summary',
    title: 'Purchases & Suppliers',
    description: 'Purchase orders, supplier spend & accounts payable ageing',
    icon: Truck,
    color: '#B45309',
    bg: '#FEF3C7',
    perms: [Permissions.REPORT_PURCHASE_READ, Permissions.REPORT_SUPPLIER_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'payments/summary',
    title: 'Payment Analytics',
    description: 'Payment methods, success rate, cash vs cashless ratio',
    icon: CreditCard,
    color: '#1D4ED8',
    bg: '#DBEAFE',
    perms: [Permissions.REPORT_PAYMENT_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'credit/summary',
    title: 'Credit & Debt',
    description: 'Accounts receivable, debt ageing & credit limit alerts',
    icon: Clock,
    color: '#DC2626',
    bg: '#FEE2E2',
    perms: [Permissions.REPORT_CREDIT_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'returns/summary',
    title: 'Returns & Refunds',
    description: 'Return reasons, damaged goods & financial impact',
    icon: RotateCcw,
    color: '#EA580C',
    bg: '#FFEDD5',
    perms: [Permissions.REPORT_SALES_READ, Permissions.REPORT_INVENTORY_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'tax/summary',
    title: 'Tax & VAT Summary',
    description: 'Output VAT, input VAT, net VAT payable & exempt sales',
    icon: Landmark,
    color: '#374151',
    bg: '#F3F4F6',
    perms: [Permissions.REPORT_TAX_READ, Permissions.REPORT_FINANCIAL_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'budgets',
    title: 'Budgets vs Actual',
    description: 'Configured revenue, expense & profit target tracking',
    icon: Target,
    color: '#0F766E',
    bg: '#CCFBF1',
    perms: [Permissions.REPORT_BUDGET_READ, Permissions.REPORT_FINANCIAL_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'operations',
    title: 'Operations & SLA',
    description: 'Fulfilment timing, warehouse release queue & transfers',
    icon: Activity,
    color: '#4338CA',
    bg: '#E0E7FF',
    perms: [Permissions.REPORT_OPERATIONS_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'forecast',
    title: 'Sales & Cash Forecast',
    description: 'Historical trend forecast with 80% confidence range',
    icon: TrendingUp,
    color: '#15803D',
    bg: '#DCFCE7',
    perms: [Permissions.REPORT_FORECAST_READ, Permissions.REPORT_BUSINESS_READ, Permissions.REPORT_GENERATE],
  },
  {
    key: 'audit',
    title: 'Audit & Risk Control',
    description: 'Activity trail, negative margins & stock anomaly flags',
    icon: ShieldAlert,
    color: colors.info,
    bg: colors.infoSoft,
    perms: [Permissions.REPORT_AUDIT_READ, Permissions.AUDIT_READ],
  },
];

export default function ReportsHubScreen() {
  const router = useRouter();
  const { isAdmin, isSuperAdmin, canAny } = useRole();

  const visibleModules = useMemo(() => {
    if (isAdmin || isSuperAdmin) return BI_MODULES;
    return BI_MODULES.filter((m) => canAny(m.perms));
  }, [isAdmin, isSuperAdmin, canAny]);

  return (
    <Screen scroll={false} padded={false} header={<ScreenHeader title="Business Intelligence" showBack />}>
      <FlatList
        data={visibleModules}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <Text style={styles.intro}>
            Centralized, real-time analytics across sales, finance, inventory, customers, operations, and AI advisory.
          </Text>
        }
        renderItem={({ item }) => {
          const Icon = item.icon;
          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => {
                if (item.route) {
                  router.push(item.route);
                } else {
                  router.push({
                    pathname: '/reports/bi-detail',
                    params: { endpoint: item.key, title: item.title },
                  });
                }
              }}
            >
              <View style={styles.row}>
                <View style={[styles.iconWrap, { backgroundColor: item.bg }]}>
                  <Icon size={22} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.subtitle}>{item.description}</Text>
                </View>
                <ChevronRight size={18} color={colors.gray[400]} />
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No BI modules are permitted for your role.</Text>
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  intro: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    lineHeight: 20,
    marginBottom: spacing[4],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  subtitle: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
    lineHeight: 16,
  },
  empty: { padding: spacing[8], alignItems: 'center' },
  emptyText: { fontSize: typography.size.sm, color: colors.gray[500] },
});
