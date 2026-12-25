import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { BookOpen, FileText, Crown, ArrowRight, AlertTriangle, RefreshCw, Palette } from 'lucide-react-native';
import useSubscription from '../../../../hooks/useSubscription';
import { useCurrency } from '../../../../hooks/useCurrency';
import StudioAndDocumentsService from '../../../../services/studioAndDocumentsService';
import { colors, spacing, typography, radius } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import { PermissionGuard } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';
import Button from '../../../../components/ui/Button';

export default function BusinessDocumentsHub() {
  const router = useRouter();
  const { hasFeature, loading: subLoading, error: subError, refresh: refreshSub, plan } = useSubscription();
  const { format } = useCurrency();

  const hasCatalogue = hasFeature('productCatalogue');
  const hasQuotation = hasFeature('quotationManagement');
  const isEnterprise = hasCatalogue || hasQuotation;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dash, setDash] = useState(null);
  const [catalogueCount, setCatalogueCount] = useState(0);

  const loadData = useCallback(async () => {
    if (!isEnterprise) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const [qDash, cats] = await Promise.all([
        hasQuotation ? StudioAndDocumentsService.getQuotationDashboard() : Promise.resolve(null),
        hasCatalogue ? StudioAndDocumentsService.listCatalogues() : Promise.resolve([]),
      ]);
      setDash(qDash);
      setCatalogueCount(cats?.length || 0);
    } catch {
      // ignore initial error safely
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isEnterprise, hasQuotation, hasCatalogue]);

  useFocusEffect(
    useCallback(() => {
      refreshSub();
    }, [refreshSub]),
  );

  useEffect(() => {
    if (!subLoading) loadData();
  }, [subLoading, loadData]);

  return (
    <Screen scroll={false} padded={false} header={<ScreenHeader title="Business Documents" showBack />}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} />}
      >
        {!subLoading && !isEnterprise ? (
          <Card style={styles.upgradeCard}>
            <View style={styles.crownRow}>
              <Crown size={24} color="#D97706" />
              <Text style={styles.upgradeTitle}>
                {subError ? 'Unable to Verify Subscription' : 'Enterprise Exclusive Feature'}
              </Text>
            </View>
            <Text style={styles.upgradeBody}>
              {subError
                ? (subError?.userMessage || 'Could not load your active subscription. Tap Refresh to try again.')
                : `Product Catalogue Generator & Sales Quotation Management are included exclusively on the Storler Enterprise plan.${plan?.name ? ` Current plan: ${plan.name}.` : ''}`}
            </Text>
            <Button
              variant="secondary"
              fullWidth
              onPress={() => { setRefreshing(true); refreshSub(); }}
              icon={<RefreshCw size={16} color={colors.gray[800]} />}
              style={{ marginTop: spacing[3] }}
            >
              Refresh Subscription Status
            </Button>
            {!subError && (
              <Button
                variant="primary"
                fullWidth
                onPress={() => router.push('/(app)/(stacks)/subscription')}
                style={{ marginTop: spacing[2] }}
              >
                Upgrade to Enterprise
              </Button>
            )}
          </Card>
        ) : (subLoading || loading) ? (
          <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
        ) : (
          <>
            {dash?.summary && (
              <View style={styles.kpiGrid}>
                <Card style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Pending Quotes</Text>
                  <Text style={styles.kpiValue}>{dash.summary.pendingCount}</Text>
                  <Text style={styles.kpiSub}>{format(dash.summary.pendingValue)}</Text>
                </Card>
                <Card style={styles.kpiCard}>
                  <Text style={styles.kpiLabel}>Conversion Rate</Text>
                  <Text style={[styles.kpiValue, { color: '#16A34A' }]}>{dash.summary.conversionRatePercent}%</Text>
                  <Text style={styles.kpiSub}>{dash.summary.convertedCount} converted</Text>
                </Card>
              </View>
            )}

            <PermissionGuard anyOf={[Permissions.DOCUMENT_TEMPLATE_MANAGE]}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/(app)/(stacks)/documents/studio')}
              >
                <Card style={[styles.navCard, { borderColor: colors.primary, borderWidth: 1 }]}>
                  <View style={[styles.iconCircle, { backgroundColor: '#F5F3FF' }]}>
                    <Palette size={22} color="#7C3AED" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.navTitle}>Document Design Studio (AI)</Text>
                    <Text style={styles.navSub}>
                      15 catalogue & 10 quotation templates • Brand colours, layouts & AI generator
                    </Text>
                  </View>
                  <ArrowRight size={18} color={colors.gray[400]} />
                </Card>
              </TouchableOpacity>
            </PermissionGuard>

            <PermissionGuard anyOf={[Permissions.CATALOGUE_READ]}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/(app)/(stacks)/documents/catalogues')}
              >
                <Card style={styles.navCard}>
                  <View style={styles.iconCircle}>
                    <BookOpen size={22} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.navTitle}>Product Catalogue Generator</Text>
                    <Text style={styles.navSub}>
                      {catalogueCount} saved catalogues • 4 print-ready PDF templates with AI Studio photos
                    </Text>
                  </View>
                  <ArrowRight size={18} color={colors.gray[400]} />
                </Card>
              </TouchableOpacity>
            </PermissionGuard>

            <PermissionGuard anyOf={[Permissions.QUOTATION_READ]}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/(app)/(stacks)/documents/quotations')}
              >
                <Card style={styles.navCard}>
                  <View style={[styles.iconCircle, { backgroundColor: '#ECFDF5' }]}>
                    <FileText size={22} color="#059669" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.navTitle}>Quotation Management</Text>
                    <Text style={styles.navSub}>
                      Create proforma quotes, track customer approvals, export PDF & convert to sales
                    </Text>
                  </View>
                  <ArrowRight size={18} color={colors.gray[400]} />
                </Card>
              </TouchableOpacity>
            </PermissionGuard>

            {dash?.expiringSoon?.length > 0 && (
              <Card style={{ marginTop: spacing[2] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <AlertTriangle size={16} color="#D97706" />
                  <Text style={styles.sectionTitle}>Expiring Soon</Text>
                </View>
                {dash.expiringSoon.map((q) => (
                  <View key={q._id} style={styles.expiryRow}>
                    <View>
                      <Text style={styles.expiryNum}>{q.quotationNumber}</Text>
                      <Text style={styles.expiryCust}>{q.customerSnapshot?.name}</Text>
                    </View>
                    <Text style={styles.expiryAmt}>{format(q.totalAmount)}</Text>
                  </View>
                ))}
              </Card>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { padding: spacing[8], alignItems: 'center' },
  upgradeCard: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
  crownRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  upgradeTitle: { fontSize: typography.size.base, fontWeight: '700', color: '#92400E' },
  upgradeBody: { fontSize: typography.size.sm, color: '#78350F', lineHeight: 20 },
  kpiGrid: { flexDirection: 'row', gap: spacing[3], marginBottom: spacing[3] },
  kpiCard: { flex: 1 },
  kpiLabel: { fontSize: 12, color: colors.gray[500], fontWeight: '600' },
  kpiValue: { fontSize: 22, fontWeight: '800', color: colors.gray[900], marginVertical: 2 },
  kpiSub: { fontSize: 11, color: colors.gray[600] },
  navCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing[3] },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: { fontSize: typography.size.base, fontWeight: '700', color: colors.gray[900] },
  navSub: { fontSize: 12, color: colors.gray[500], marginTop: 2 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.gray[900] },
  expiryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  expiryNum: { fontSize: 13, fontWeight: '700', color: colors.gray[800] },
  expiryCust: { fontSize: 11, color: colors.gray[500] },
  expiryAmt: { fontSize: 13, fontWeight: '700', color: '#D97706' },
});
