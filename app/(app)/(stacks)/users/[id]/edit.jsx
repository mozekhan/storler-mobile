// app/(app)/(stacks)/staff/[id]/edit.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Save } from 'lucide-react-native';
import { useAuth } from '../../../../../hooks/useAuth';
import api from '../../../../../services/api';
import {
  colors, spacing, typography, radius,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Button from '../../../../../components/ui/Button';
import Input from '../../../../../components/ui/Input';

const ALL_ROLES = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'SALES_MANAGER', label: 'Sales Manager' },
  { value: 'SALES_ATTENDANT', label: 'Sales Attendant' },
  { value: 'FINANCE_MANAGER', label: 'Finance Manager' },
  { value: 'FINANCE_CASHIER', label: 'Finance Cashier' },
  { value: 'WAREHOUSE_MANAGER', label: 'Warehouse Manager' },
  { value: 'WAREHOUSE_STAFF', label: 'Warehouse Staff' },
];

export default function EditStaffScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user: me } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stores, setStores] = useState([]);
  const [form, setForm] = useState(null);

  const availableRoles = ALL_ROLES.filter((r) => {
    if (me?.role === 'SUPER_ADMIN' || me?.role === 'BUSINESS_OWNER') return true;
    if (me?.role === 'ADMIN') return r.value !== 'SUPER_ADMIN';
    if (me?.role === 'SALES_MANAGER') return r.value === 'SALES_ATTENDANT';
    if (me?.role === 'FINANCE_MANAGER') return r.value === 'FINANCE_CASHIER';
    if (me?.role === 'WAREHOUSE_MANAGER') return r.value === 'WAREHOUSE_STAFF';
    return false;
  });

  useEffect(() => {
    (async () => {
      try {
        const [staffRes, storesRes] = await Promise.all([
          api.get(`/users/${id}`),
          api.get('/stores', { params: { limit: 100 } }),
        ]);
        const u = staffRes.data.data;
        setStores(storesRes.data.data.stores || []);
        setForm({
          firstName: u.firstName || '',
          lastName: u.lastName || '',
          email: u.email || '',
          phone: u.phone || '',
          role: u.role,
          storeId: u.storeId?._id || u.storeId || '',
          isActive: u.isActive !== false,
        });
      } catch {
        Alert.alert('Error', 'Failed to load staff');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      return Alert.alert('Missing info', 'First and last name are required');
    }
    setSaving(true);
    try {
      await api.put(`/users/${id}`, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim(),
        role: form.role,
        storeId: form.storeId || undefined,
        isActive: form.isActive,
      });
      Alert.alert('Saved', 'Staff updated', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <Screen header={<ScreenHeader title="Edit Staff" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }

  return (
    <Screen
      header={<ScreenHeader title="Edit Staff" showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Basic info</Text>

        <View style={styles.row}>
          <View style={styles.half}>
            <Input
              label="First Name *"
              value={form.firstName}
              onChangeText={(v) => set('firstName', v)}
            />
          </View>
          <View style={styles.half}>
            <Input
              label="Last Name *"
              value={form.lastName}
              onChangeText={(v) => set('lastName', v)}
            />
          </View>
        </View>

        <Input
          label="Email"
          value={form.email}
          editable={false}
          helperText="Email cannot be changed after creation"
        />

        <Input
          label="Phone"
          value={form.phone}
          onChangeText={(v) => set('phone', v)}
          keyboardType="phone-pad"
        />

        <Text style={styles.sectionTitle}>Role & Access</Text>

        <Text style={styles.label}>Role</Text>
        <View style={styles.roleGrid}>
          {availableRoles.map((r) => (
            <TouchableOpacity
              key={r.value}
              onPress={() => set('role', r.value)}
              style={[styles.roleOption, form.role === r.value && styles.roleOptionActive]}
            >
              <Text style={[
                styles.roleOptionText,
                form.role === r.value && styles.roleOptionTextActive,
              ]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Store</Text>
        <View style={styles.storeGrid}>
          {stores.map((s) => (
            <TouchableOpacity
              key={s._id}
              onPress={() => set('storeId', s._id)}
              style={[
                styles.storeOption,
                form.storeId === s._id && styles.storeOptionActive,
              ]}
            >
              <Text style={[
                styles.storeOptionText,
                form.storeId === s._id && styles.storeOptionTextActive,
              ]}>
                {s.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Active</Text>
            <Text style={styles.switchHint}>
              Inactive users cannot sign in
            </Text>
          </View>
          <Switch value={form.isActive} onValueChange={(v) => set('isActive', v)} />
        </View>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={save}
          icon={<Save size={18} color={colors.white} />}
          style={{ marginTop: spacing[4] }}
        >
          Save Changes
        </Button>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing[4],
    marginBottom: spacing[3],
  },
  row: { flexDirection: 'row', gap: spacing[3] },
  half: { flex: 1 },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
    marginBottom: spacing[2],
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  roleOption: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
  },
  roleOptionActive: { backgroundColor: colors.primary },
  roleOptionText: {
    fontSize: typography.size.sm,
    color: colors.gray[700],
  },
  roleOptionTextActive: {
    color: colors.white,
    fontWeight: typography.weight.medium,
  },
  storeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  storeOption: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
  },
  storeOptionActive: { backgroundColor: colors.primary },
  storeOptionText: {
    fontSize: typography.size.sm,
    color: colors.gray[700],
  },
  storeOptionTextActive: {
    color: colors.white,
    fontWeight: typography.weight.medium,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  switchLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
  },
  switchHint: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
});