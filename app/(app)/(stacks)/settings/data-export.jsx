// app/(app)/(stacks)/settings/data-export.jsx
// Full Business & Store Data Export Screen (Pro & Enterprise Only).
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Database,
  CheckSquare,
  Square,
  Crown,
  Building2,
  Store,
} from 'lucide-react-native';
import api from '../../../../services/api';
import useAuthStore from '../../../../stores/authStore';
import { useSubscription } from '../../../../hooks/useSubscription';
import useUpgradePromptStore from '../../../../stores/upgradePromptStore';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import { colors, radius, spacing } from '../../../../constants/tokens';
import { isUpgradeHandled } from '../../../../utils/errorNormalizer';

const EXPORT_MODULES = [
  { key: 'business', label: 'Business Profile & Stores' },
  { key: 'products', label: 'Products & Barcodes' },
  { key: 'inventory', label: 'Inventory & Stock Movements' },
  { key: 'sales', label: 'Sales & Transactions' },
  { key: 'payments', label: 'Payments & Refunds' },
  { key: 'customers', label: 'Customers & Suppliers' },
  { key: 'expenses', label: 'Expenses & Quotations' },
  { key: 'staff', label: 'Staff & Roles' },
];

const FORMATS = [
  { key: 'XLSX', label: 'Excel (.xlsx)', sub: 'Multi-sheet workbook', Icon: FileSpreadsheet },
  { key: 'PDF', label: 'PDF Report', sub: 'Formatted document', Icon: FileText },
  { key: 'CSV', label: 'CSV Data', sub: 'UTF-8 spreadsheet', Icon: Database },
];

export default function DataExportScreen() {
  const { hasFeature, planCode } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);
  const currentStore = useAuthStore((s) => s.currentStore);
  const canExport = hasFeature('dataExport');

  const [format, setFormat] = useState('XLSX');
  const [scope, setScope] = useState('ENTIRE_BUSINESS');
  const [selectedModules, setSelectedModules] = useState(EXPORT_MODULES.map((m) => m.key));
  const [exporting, setExporting] = useState(false);

  const toggleModule = (key) => {
    setSelectedModules((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleExport = async () => {
    if (!canExport) {
      showUpgrade({
        code: 'FEATURE_NOT_INCLUDED',
        feature: 'dataExport',
        featureLabel: 'Full Business & Store Data Export',
        currentPlan: planCode || 'FREE',
        requiredPlan: 'PRO',
        message: 'Export complete business or store data in PDF, Excel (.xlsx), and CSV formats with the Professional plan.',
      });
      return;
    }
    if (selectedModules.length === 0) {
      return Alert.alert('Select Modules', 'Please choose at least one data module to export.');
    }

    setExporting(true);
    try {
      const res = await api.post(
        '/exports',
        {
          format,
          scope,
          storeId: scope === 'SINGLE_STORE' ? currentStore?._id || null : null,
          modules: selectedModules,
        },
        { responseType: 'arraybuffer', timeout: 60000 },
      );

      const ext = format === 'XLSX' ? 'xlsx' : format === 'CSV' ? 'csv' : 'pdf';
      const mime =
        format === 'XLSX'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : format === 'CSV'
          ? 'text/csv'
          : 'application/pdf';

      const base64 = Buffer.from(res.data, 'binary').toString('base64');
      const fileUri = `${FileSystem.cacheDirectory}storler-export-${Date.now()}.${ext}`;
      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: mime,
          dialogTitle: `Share Storler ${format} Export`,
        });
      } else {
        Alert.alert('Export Ready', `Saved export to ${fileUri}`);
      }
    } catch (err) {
      if (isUpgradeHandled(err)) return;
      Alert.alert('Export Failed', err?.response?.data?.message || err?.message || 'Could not generate export.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen header={<ScreenHeader title="Business Data Export" showBack />}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!canExport && (
          <Card style={styles.lockCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Crown size={22} color="#D97706" />
              <View style={{ flex: 1 }}>
                <Text style={styles.lockTitle}>Professional Plan Feature</Text>
                <Text style={styles.lockSub}>
                  Full Business & Store Data Export (PDF, Excel, CSV) is available on Professional and Enterprise plans.
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.upgradeBtn}
              onPress={() =>
                showUpgrade({
                  code: 'FEATURE_NOT_INCLUDED',
                  feature: 'dataExport',
                  featureLabel: 'Full Business & Store Data Export',
                  currentPlan: planCode || 'FREE',
                  requiredPlan: 'PRO',
                })
              }
            >
              <Text style={styles.upgradeBtnText}>Upgrade to Professional</Text>
            </TouchableOpacity>
          </Card>
        )}

        <Text style={styles.sectionTitle}>Export Scope</Text>
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.scopeCard, scope === 'ENTIRE_BUSINESS' && styles.cardActive]}
            onPress={() => setScope('ENTIRE_BUSINESS')}
          >
            <Building2 size={18} color={scope === 'ENTIRE_BUSINESS' ? colors.primary : colors.gray[500]} />
            <Text style={[styles.scopeTitle, scope === 'ENTIRE_BUSINESS' && styles.textActive]}>Entire Business</Text>
            <Text style={styles.scopeSub}>All stores & records</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.scopeCard, scope === 'SINGLE_STORE' && styles.cardActive]}
            onPress={() => setScope('SINGLE_STORE')}
          >
            <Store size={18} color={scope === 'SINGLE_STORE' ? colors.primary : colors.gray[500]} />
            <Text style={[styles.scopeTitle, scope === 'SINGLE_STORE' && styles.textActive]}>Active Store</Text>
            <Text style={styles.scopeSub} numberOfLines={1}>{currentStore?.name || 'Current store'}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Export Format</Text>
        <View style={styles.row}>
          {FORMATS.map((f) => {
            const Icon = f.Icon;
            const active = format === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.fmtCard, active && styles.cardActive]}
                onPress={() => setFormat(f.key)}
              >
                <Icon size={18} color={active ? colors.primary : colors.gray[500]} />
                <Text style={[styles.fmtTitle, active && styles.textActive]}>{f.label}</Text>
                <Text style={styles.fmtSub}>{f.sub}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Included Data Modules</Text>
        <Card style={styles.moduleCard}>
          {EXPORT_MODULES.map((m) => {
            const checked = selectedModules.includes(m.key);
            return (
              <TouchableOpacity
                key={m.key}
                style={styles.moduleRow}
                onPress={() => toggleModule(m.key)}
              >
                {checked ? (
                  <CheckSquare size={18} color={colors.primary} />
                ) : (
                  <Square size={18} color={colors.gray[400]} />
                )}
                <Text style={styles.moduleLabel}>{m.label}</Text>
              </TouchableOpacity>
            );
          })}
        </Card>

        <TouchableOpacity
          style={[styles.exportBtn, exporting && { opacity: 0.65 }]}
          onPress={handleExport}
          disabled={exporting}
        >
          {exporting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Download size={18} color="#FFFFFF" />
              <Text style={styles.exportBtnText}>
                {canExport ? `Generate ${format} Export` : 'Unlock with Professional'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], gap: 12, paddingBottom: 40 },
  lockCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  lockTitle: { fontSize: 14, fontWeight: '800', color: '#92400E' },
  lockSub: { fontSize: 12, color: '#B45309', marginTop: 2, lineHeight: 17 },
  upgradeBtn: {
    backgroundColor: '#D97706',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  upgradeBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#475569', textTransform: 'uppercase', marginTop: 4 },
  row: { flexDirection: 'row', gap: 10 },
  scopeCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: radius.md,
    padding: 12,
    gap: 4,
  },
  fmtCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: radius.md,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
  cardActive: { borderColor: colors.primary, backgroundColor: '#EEF2FF' },
  scopeTitle: { fontSize: 13.5, fontWeight: '700', color: '#1E293B' },
  scopeSub: { fontSize: 11, color: '#64748B' },
  fmtTitle: { fontSize: 12, fontWeight: '700', color: '#1E293B', textAlign: 'center' },
  fmtSub: { fontSize: 10, color: '#64748B', textAlign: 'center' },
  textActive: { color: colors.primary },
  moduleCard: { padding: 12, gap: 2 },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  moduleLabel: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.primary,
    marginTop: 8,
  },
  exportBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
