import React, { useEffect, useState, useCallback } from 'react';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Plus, Search, Users } from 'lucide-react-native';
import api from '../../../../services/api';
import { usePricingStore } from '../../../../stores/pricingStore';
import { useCurrency } from '../../../../hooks/useCurrency';
import { colors, spacing, typography, radius } from '../../../../constants/tokens';
import Card from '../../../../components/ui/Card';
import { PermissionAction } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';
import Button from '../../../../components/ui/Button';
import SelectWithInfo from '../../../../components/ui/SelectWithInfo';

export default function MobileCustomersScreen() {
  const router = useRouter();
  const { format } = useCurrency();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    customerGroup: 'RETAIL',
    customerGroupId: '',
    assignedPriceListId: '',
  });
  const priceLists = usePricingStore((s) => s.priceLists);
  const customerGroups = usePricingStore((s) => s.customerGroups);
  const fetchPricingConfig = usePricingStore((s) => s.fetchPricingConfig);

  useEffect(() => {
    fetchPricingConfig().catch(() => {});
  }, [fetchPricingConfig]);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/customers', { params: { search: search || undefined, limit: 100 } });
      setCustomers(res.data?.data?.customers || []);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const handleCreate = async () => {
    if (!form.name.trim()) {
      Alert.alert('Required', 'Customer name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        email: form.email.trim() || undefined,
        customerGroup: form.customerGroup || 'RETAIL',
        ...(form.customerGroupId ? { customerGroupId: form.customerGroupId } : {}),
        ...(form.assignedPriceListId ? { assignedPriceListId: form.assignedPriceListId } : {}),
      };
      await api.post('/customers', payload);
      setForm({ name: '', phone: '', email: '', customerGroup: 'RETAIL', customerGroupId: '', assignedPriceListId: '' });
      setShowAdd(false);
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to create customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.gray[800]} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Customers</Text>
          <Text style={styles.sub}>{customers.length} customer records</Text>
        </View>
        <PermissionAction
          anyOf={[Permissions.CUSTOMER_MANAGE]}
          restrictedTitle="Cannot Add Customers"
          restrictedMessage="Your current role can view customer records, but does not have permission to add or edit customers. Contact your business administrator for assistance."
          style={styles.addBtn}
          onPress={() => setShowAdd((v) => !v)}
        >
          <Plus size={16} color={colors.white} />
          <Text style={styles.addBtnText}>Add</Text>
        </PermissionAction>
      </View>

      <View style={styles.searchWrap}>
        <Search size={16} color={colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, phone, or email..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        {showAdd && (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>New Customer</Text>
            <TextInput style={styles.input} placeholder="Full Name *" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
            <TextInput style={styles.input} placeholder="Phone" keyboardType="phone-pad" value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} />
            <TextInput style={styles.input} placeholder="Email" keyboardType="email-address" value={form.email} onChangeText={(v) => setForm({ ...form, email: v })} />
            <SelectWithInfo
              label="Customer Group"
              infoKey="customerGroup"
              value={form.customerGroupId || form.customerGroup}
              options={[
                { value: 'RETAIL', label: 'Retail (Standard)', description: 'Standard walk-in or retail buyer.' },
                { value: 'WHOLESALE', label: 'Wholesale', description: 'Bulk buyer eligible for wholesale pricing.' },
                { value: 'CORPORATE', label: 'Corporate / Contract', description: 'Corporate or contract customer.' },
                ...(customerGroups || []).map((g) => ({
                  value: g._id,
                  label: g.name,
                  description: g.defaultDiscountPercent ? `Default group discount: ${g.defaultDiscountPercent}%` : 'Custom customer group',
                })),
              ]}
              onSelect={(val) => {
                const isObjId = (customerGroups || []).some((g) => String(g._id) === String(val));
                setForm({
                  ...form,
                  customerGroupId: isObjId ? val : '',
                  customerGroup: isObjId ? 'CUSTOM' : val,
                });
              }}
            />
            {(priceLists || []).length > 0 && (
              <SelectWithInfo
                label="Assigned Price List"
                infoKey="assignedPriceList"
                placeholder="Use Business Default"
                value={form.assignedPriceListId}
                options={[
                  { value: '', label: 'Use Business Default', description: 'Inherits the store/business default price list.' },
                  ...(priceLists || []).map((pl) => ({
                    value: pl._id,
                    label: pl.name,
                    description: `${pl.code || ''} · ${pl.currency || ''}`.trim(),
                  })),
                ]}
                onSelect={(val) => setForm({ ...form, assignedPriceListId: val })}
              />
            )}
            <Button variant="primary" fullWidth loading={saving} onPress={handleCreate}>Save Customer</Button>
          </Card>
        )}

        {loading ? (
          <StorlerLoader />
        ) : customers.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Users size={36} color={colors.gray[300]} />
            <Text style={styles.emptyText}>No customers found.</Text>
          </Card>
        ) : (
          customers.map((c) => (
            <Card key={c._id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{c.name}</Text>
                  <Text style={styles.cardSub}>{c.phone || c.email || 'No contact'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.spent}>{format(c.totalSpent || 0)}</Text>
                  <Text style={styles.badge}>{c.customerGroupId?.name || c.customerGroup || 'RETAIL'}</Text>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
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
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md },
  addBtnText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: spacing[4],
    marginBottom: 0,
    paddingHorizontal: 12,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: colors.gray[900] },
  content: { padding: spacing[4], gap: spacing[3], paddingBottom: 40 },
  card: { padding: spacing[4] },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.gray[900] },
  cardSub: { fontSize: 12, color: colors.gray[500], marginTop: 2 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spent: { fontSize: 14, fontWeight: '700', color: colors.primary },
  badge: { fontSize: 11, color: colors.gray[600], marginTop: 2 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 10, marginTop: 8, marginBottom: 8, backgroundColor: colors.gray[50] },
  emptyCard: { padding: spacing[6], alignItems: 'center', gap: 8 },
  emptyText: { color: colors.gray[500], fontSize: 14 },
});
