import React, { useEffect, useState, useCallback } from 'react';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Switch,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ShieldCheck,
  Tags,
  Sliders,
  Check,
  XCircle,
  Plus,
  Save,
} from 'lucide-react-native';
import PricingService from '../../../../services/pricingService';
import { usePricingStore } from '../../../../stores/pricingStore';
import { useCurrency } from '../../../../hooks/useCurrency';
import { colors, spacing, typography, radius } from '../../../../constants/tokens';
import { OPTION_HELP } from '../../../../constants/fieldHelp';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import InfoLabel from '../../../../components/ui/InfoLabel';
import SelectWithInfo from '../../../../components/ui/SelectWithInfo';

export default function MobilePricingHubScreen() {
  const router = useRouter();
  const { format } = useCurrency();
  const [tab, setTab] = useState('approvals');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [approvals, setApprovals] = useState([]);
  const [priceLists, setPriceLists] = useState([]);
  const [settings, setSettings] = useState(null);
  const [newListName, setNewListName] = useState('');
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = useCallback(async () => {
    try {
      const [appr, lists, sett] = await Promise.all([
        PricingService.listApprovals('PENDING').catch(() => []),
        PricingService.listPriceLists().catch(() => []),
        PricingService.getSettings().catch(() => null),
      ]);
      setApprovals(appr || []);
      setPriceLists(lists || []);
      setSettings(sett);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (id) => {
    try {
      const res = await PricingService.approveRequest(id, 'Approved on Mobile');
      Alert.alert(
        'Override Approved',
        `Single-use Approval Token:\n${res?.approvalToken || 'Generated'}\n\nShare this token with the sales attendant to complete checkout.`,
      );
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to approve');
    }
  };

  const handleReject = async (id) => {
    if (!rejectReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a rejection reason.');
      return;
    }
    try {
      await PricingService.rejectRequest(id, rejectReason.trim());
      setRejectId(null);
      setRejectReason('');
      Alert.alert('Rejected', 'Price override request rejected.');
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to reject');
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const saved = await PricingService.updateSettings(settings);
      await usePricingStore.getState().invalidate({ configVersion: saved?.configVersion });
      Alert.alert('Saved', `Pricing settings updated (v${saved?.configVersion || ''}) and synced across the app.`);
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAddList = async () => {
    if (!newListName.trim()) return;
    try {
      await PricingService.createPriceList({ name: newListName.trim() });
      await usePricingStore.getState().invalidate();
      setNewListName('');
      Alert.alert('Created', `Price list "${newListName.trim()}" created.`);
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to create price list');
    }
  };

  const handleToggleList = async (id) => {
    try {
      await PricingService.togglePriceList(id);
      await usePricingStore.getState().invalidate();
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to toggle price list');
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.gray[800]} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Pricing Engine</Text>
          <Text style={styles.sub}>Approvals, Price Lists & Policies</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {[
          { key: 'approvals', label: `Approvals (${approvals.length})`, icon: ShieldCheck },
          { key: 'lists', label: `Lists (${priceLists.length})`, icon: Tags },
          { key: 'settings', label: 'Settings', icon: Sliders },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setTab(t.key)}
            >
              <Icon size={14} color={active ? colors.white : colors.gray[600]} />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <StorlerLoader />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        >
          {tab === 'approvals' && (
            <>
              {approvals.length === 0 ? (
                <Card style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No pending price override approvals.</Text>
                </Card>
              ) : (
                approvals.map((a) => (
                  <Card key={a._id} style={styles.card}>
                    <Text style={styles.cardTitle}>
                      {a.requestedBy?.firstName} {a.requestedBy?.lastName} · {a.contextType}
                    </Text>
                    <Text style={styles.cardSub}>Reason: {a.reason}</Text>
                    <Text style={styles.discountText}>
                      Discount: {format(a.totalDiscountAmount || 0)} → Total: {format(a.totalRequestedAmount || 0)}
                    </Text>

                    {(a.items || []).map((it, idx) => (
                      <View key={idx} style={styles.lineItem}>
                        <Text style={styles.lineName}>{it.productName} × {it.quantity}</Text>
                        <Text style={styles.linePrice}>
                          {format(it.standardUnitPrice)} → {format(it.requestedUnitPrice)}
                        </Text>
                      </View>
                    ))}

                    {rejectId === a._id ? (
                      <View style={{ marginTop: 10 }}>
                        <TextInput
                          style={styles.input}
                          placeholder="Rejection reason..."
                          value={rejectReason}
                          onChangeText={setRejectReason}
                        />
                        <View style={styles.actionRow}>
                          <Button variant="ghost" style={{ flex: 1 }} onPress={() => setRejectId(null)}>
                            Cancel
                          </Button>
                          <Button variant="primary" style={{ flex: 1 }} onPress={() => handleReject(a._id)}>
                            Confirm Reject
                          </Button>
                        </View>
                      </View>
                    ) : (
                      <View style={styles.actionRow}>
                        <TouchableOpacity style={styles.approveBtn} onPress={() => handleApprove(a._id)}>
                          <Check size={16} color={colors.white} />
                          <Text style={styles.btnText}>Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.rejectBtn} onPress={() => setRejectId(a._id)}>
                          <XCircle size={16} color={colors.white} />
                          <Text style={styles.btnText}>Reject</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </Card>
                ))
              )}
            </>
          )}

          {tab === 'lists' && (
            <>
              <Card style={styles.card}>
                <Text style={styles.cardTitle}>Create Custom Price List</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <TextInput
                    style={[styles.input, { flex: 1, marginBottom: 0 }]}
                    placeholder="e.g. Wholesale, Distributor, VIP"
                    value={newListName}
                    onChangeText={setNewListName}
                  />
                  <TouchableOpacity style={styles.approveBtn} onPress={handleAddList}>
                    <Plus size={16} color={colors.white} />
                    <Text style={styles.btnText}>Add</Text>
                  </TouchableOpacity>
                </View>
              </Card>

              {priceLists.map((pl) => (
                <Card key={pl._id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{pl.name}</Text>
                      <Text style={styles.cardSub}>
                        {pl.code} · {pl.currency} · {pl.isActive === false ? 'Inactive' : 'Active'}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      {pl.isDefault && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>Default</Text>
                        </View>
                      )}
                      {!pl.isDefault && (
                        <TouchableOpacity
                          onPress={() => handleToggleList(pl._id)}
                          style={[styles.chip, pl.isActive !== false && styles.chipActive]}
                        >
                          <Text style={[styles.chipText, pl.isActive !== false && styles.chipTextActive]}>
                            {pl.isActive === false ? 'Enable' : 'Active'}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </Card>
              ))}
            </>
          )}

          {tab === 'settings' && settings && (
            <Card style={styles.card}>
              <SelectWithInfo
                label="Default Pricing Method"
                infoKey="defaultPricingMethod"
                value={settings.defaultPricingMethod || 'FIXED'}
                options={[
                  { value: 'FIXED', label: 'Fixed Pricing', description: OPTION_HELP.pricingMode.FIXED },
                  { value: 'NEGOTIABLE', label: 'Negotiable Pricing', description: OPTION_HELP.pricingMode.NEGOTIABLE },
                  { value: 'MULTI_LIST', label: 'Multi-Price Lists (Retail/Wholesale)', description: OPTION_HELP.pricingMode.MULTI_LIST },
                  { value: 'TIERED', label: 'Quantity Tiered Pricing', description: OPTION_HELP.pricingMode.TIERED },
                  { value: 'HYBRID', label: 'Hybrid (All Enabled Methods)', description: OPTION_HELP.pricingMode.HYBRID },
                ]}
                onSelect={(v) => setSettings({ ...settings, defaultPricingMethod: v })}
              />

              <SelectWithInfo
                label="Negotiation Mode"
                infoKey="negotiationMode"
                value={settings.negotiation?.mode || 'CONTROLLED'}
                options={[
                  { value: 'DISABLED', label: 'Disabled (Locked Prices)', description: OPTION_HELP.negotiationMode.DISABLED },
                  { value: 'CONTROLLED', label: 'Controlled (Role Limits)', description: OPTION_HELP.negotiationMode.CONTROLLED },
                  { value: 'FLEXIBLE_WITH_APPROVAL', label: 'Flexible with Manager Approval', description: OPTION_HELP.negotiationMode.FLEXIBLE_WITH_APPROVAL },
                ]}
                onSelect={(m) => setSettings({ ...settings, negotiation: { ...settings.negotiation, mode: m } })}
              />

              <SelectWithInfo
                label="Discount Stacking Policy"
                infoKey="discountStacking"
                value={settings.discountStacking?.mode || 'PRIORITY_FIRST'}
                options={[
                  { value: 'PRIORITY_FIRST', label: 'Priority First', description: OPTION_HELP.stackingMode.PRIORITY_FIRST },
                  { value: 'BEST_PRICE', label: 'Best Price for Customer', description: OPTION_HELP.stackingMode.BEST_PRICE },
                  { value: 'STACK_ALL', label: 'Stack All Eligible Rules', description: OPTION_HELP.stackingMode.STACK_ALL },
                  { value: 'EXCLUSIVE', label: 'Exclusive (Single Discount Only)', description: OPTION_HELP.stackingMode.EXCLUSIVE },
                ]}
                onSelect={(mode) => setSettings({ ...settings, discountStacking: { ...settings.discountStacking, mode } })}
              />

              <SelectWithInfo
                label="Rounding Mode"
                infoKey="roundingMode"
                value={settings.taxConfig?.roundingMode || 'HALF_UP'}
                options={[
                  { value: 'HALF_UP', label: 'Standard (Half Up)', description: OPTION_HELP.roundingMode.HALF_UP },
                  { value: 'HALF_EVEN', label: 'Banker’s (Half Even)', description: OPTION_HELP.roundingMode.HALF_EVEN },
                  { value: 'UP', label: 'Always Round Up', description: OPTION_HELP.roundingMode.UP },
                  { value: 'DOWN', label: 'Always Round Down', description: OPTION_HELP.roundingMode.DOWN },
                ]}
                onSelect={(roundingMode) => setSettings({ ...settings, taxConfig: { ...settings.taxConfig, roundingMode } })}
              />

              <View style={styles.switchRow}>
                <InfoLabel label="Allow Price Increases" infoKey="allowPriceIncrease" style={{ marginBottom: 0, flex: 1 }} />
                <Switch
                  value={settings.negotiation?.allowPriceIncrease !== false}
                  onValueChange={(v) =>
                    setSettings({
                      ...settings,
                      negotiation: { ...settings.negotiation, allowPriceIncrease: v },
                    })
                  }
                />
              </View>

              <View style={styles.switchRow}>
                <InfoLabel label="Enforce Minimum Selling Price" infoKey="enforceMinSellingPrice" style={{ marginBottom: 0, flex: 1 }} />
                <Switch
                  value={settings.minimumPricePolicy?.enforceMinSellingPrice !== false}
                  onValueChange={(v) =>
                    setSettings({
                      ...settings,
                      minimumPricePolicy: { ...settings.minimumPricePolicy, enforceMinSellingPrice: v },
                    })
                  }
                />
              </View>

              <View style={styles.switchRow}>
                <InfoLabel label="Block Sales Below Cost" infoKey="blockBelowCost" style={{ marginBottom: 0, flex: 1 }} />
                <Switch
                  value={settings.minimumPricePolicy?.blockBelowCost !== false}
                  onValueChange={(v) =>
                    setSettings({
                      ...settings,
                      minimumPricePolicy: { ...settings.minimumPricePolicy, blockBelowCost: v },
                    })
                  }
                />
              </View>

              <View style={styles.switchRow}>
                <InfoLabel label="Tax-Inclusive Pricing" infoKey="taxInclusive" style={{ marginBottom: 0, flex: 1 }} />
                <Switch
                  value={Boolean(settings.taxConfig?.taxInclusive)}
                  onValueChange={(v) =>
                    setSettings({ ...settings, taxConfig: { ...settings.taxConfig, taxInclusive: v } })
                  }
                />
              </View>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={saving}
                onPress={handleSaveSettings}
                style={{ marginTop: 14 }}
                icon={<Save size={16} color={colors.white} />}
              >
                Save Pricing Settings
              </Button>
            </Card>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[12] || 48,
    paddingBottom: spacing[3],
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { padding: 6 },
  title: { fontSize: typography.size.lg, fontWeight: '700', color: colors.gray[900] },
  sub: { fontSize: typography.size.xs, color: colors.gray[500] },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: radius.md,
    backgroundColor: colors.gray[100],
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.gray[700] },
  tabTextActive: { color: colors.white },
  content: { padding: spacing[4], gap: spacing[3], paddingBottom: 40 },
  card: { padding: spacing[4] },
  emptyCard: { padding: spacing[6], alignItems: 'center' },
  emptyText: { color: colors.gray[500], fontSize: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.gray[900] },
  cardSub: { fontSize: 12, color: colors.gray[500], marginTop: 2 },
  discountText: { fontSize: 13, fontWeight: '700', color: colors.error, marginTop: 6 },
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
    marginTop: 6,
  },
  lineName: { fontSize: 13, color: colors.gray[800], flex: 1 },
  linePrice: { fontSize: 12, fontWeight: '700', color: colors.primary },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#059669',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#DC2626',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  btnText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.gray[900],
    backgroundColor: colors.gray[50],
    marginBottom: 8,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { backgroundColor: colors.primarySoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.md },
  badgeText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '600', color: colors.gray[700] },
  chipTextActive: { color: colors.white },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  switchLabel: { fontSize: 13, fontWeight: '600', color: colors.gray[800] },
});
