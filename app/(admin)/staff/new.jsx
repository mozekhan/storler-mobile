// app/(app)/(stacks)/staff/new.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { UserPlus } from 'lucide-react-native';
import { useAuth } from '../../../hooks/useAuth';
import api from '../../../services/api';
import { UsageLimitIndicator } from '../../../components/subscription';
import { useSubscriptionStore } from '../../../stores/subscriptionStore';
import { getUserFriendlyErrorMessage, isUpgradeHandled } from '../../../utils/errorNormalizer';
import {
  colors, spacing, typography, radius,
} from '../../../constants/tokens';
import Screen from '../../../components/ui/Screen';
import ScreenHeader from '../../../components/ui/ScreenHeader';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

const ALL_ROLES = [
  { value: 'SALES_MANAGER', label: 'Sales Manager' },
  { value: 'SALES_ATTENDANT', label: 'Sales Attendant' },
  { value: 'FINANCE_MANAGER', label: 'Finance Manager' },
  { value: 'FINANCE_CASHIER', label: 'Finance Cashier' },
  { value: 'WAREHOUSE_MANAGER', label: 'Warehouse Manager' },
  { value: 'WAREHOUSE_STAFF', label: 'Warehouse Staff' },
  { value: 'ADMIN', label: 'Admin' },
];

const ADMIN_ONLY_ROLES = ['ADMIN'];
const SUPER_ADMIN_ONLY_ROLES = ['SUPER_ADMIN'];

export default function NewStaffScreen() {
  const router = useRouter();
  const { user: me } = useAuth();
  const [stores, setStores] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    role: 'SALES_ATTENDANT',
    storeId: '',
  });

  const availableRoles = ALL_ROLES.filter((r) => {
    if (me?.role === 'SUPER_ADMIN' || me?.role === 'BUSINESS_OWNER') return true;
    if (me?.role === 'ADMIN') return !SUPER_ADMIN_ONLY_ROLES.includes(r.value);
    // Managers can only create staff in their own domain
    if (me?.role === 'SALES_MANAGER') return ['SALES_ATTENDANT'].includes(r.value);
    if (me?.role === 'FINANCE_MANAGER') return ['FINANCE_CASHIER'].includes(r.value);
    if (me?.role === 'WAREHOUSE_MANAGER') return ['WAREHOUSE_STAFF'].includes(r.value);
    return false;
  });

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/stores', { params: { limit: 100 } });
        const list = res.data.data.stores || [];
        setStores(list);
        if (list.length === 1) {
          setForm((f) => ({ ...f, storeId: list[0]._id }));
        }
      } catch {}
    })();
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
      return Alert.alert('Missing info', 'First name, last name, and email are required');
    }
    if (!form.password || form.password.length < 8) {
      return Alert.alert('Invalid password', 'Password must be at least 8 characters');
    }
    if (!form.storeId) {
      return Alert.alert('Missing store', 'Please select a store');
    }
    setSaving(true);
    try {
      await api.post('/users', {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
        storeId: form.storeId,
      });
      useSubscriptionStore.getState().fetchCurrent({ force: true }).catch(() => {});
      Alert.alert('Staff created', `${form.firstName} ${form.lastName} has been added`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      if (!isUpgradeHandled(err)) {
        Alert.alert('Unable to Add Staff', getUserFriendlyErrorMessage(err, 'Could not add staff member. Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      header={<ScreenHeader title="Add Staff" showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content}>
        <UsageLimitIndicator limitKey="staff" label="Staff Members" returnTo="/(admin)/staff/new" />
        <Text style={styles.sectionTitle}>Basic info</Text>

        <View style={styles.row}>
          <View style={styles.half}>
            <Input
              label="First Name *"
              value={form.firstName}
              onChangeText={(v) => set('firstName', v)}
              autoCapitalize="words"
            />
          </View>
          <View style={styles.half}>
            <Input
              label="Last Name *"
              value={form.lastName}
              onChangeText={(v) => set('lastName', v)}
              autoCapitalize="words"
            />
          </View>
        </View>

        <Input
          label="Email *"
          value={form.email}
          onChangeText={(v) => set('email', v)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />

        <Input
          label="Phone"
          value={form.phone}
          onChangeText={(v) => set('phone', v)}
          keyboardType="phone-pad"
        />

        <Input
          label="Password *"
          value={form.password}
          onChangeText={(v) => set('password', v)}
          secureTextEntry
          helperText="At least 8 characters. Share with the staff member."
        />

        <Text style={styles.sectionTitle}>Role & Access</Text>

        <Text style={styles.label}>Role *</Text>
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

        <Text style={styles.label}>Store *</Text>
        {stores.length === 0 ? (
          <Text style={styles.noStores}>
            No stores available. Create a store first.
          </Text>
        ) : stores.length === 1 ? (
          <Text style={styles.singleStore}>
            {stores[0].name} (auto-assigned)
          </Text>
        ) : (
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
        )}

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={save}
          icon={<UserPlus size={18} color={colors.white} />}
          style={{ marginTop: spacing[4] }}
        >
          Create Staff
        </Button>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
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
  noStores: { fontSize: typography.size.sm, color: colors.error },
  singleStore: {
    fontSize: typography.size.sm,
    color: colors.primary,
    fontWeight: typography.weight.medium,
  },
  storeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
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
});