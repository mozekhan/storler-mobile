// app/(app)/(stacks)/stores/[id]/edit.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Switch, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Save } from 'lucide-react-native';
import api from '../../../../../services/api';
import {
  colors, spacing, typography,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Button from '../../../../../components/ui/Button';
import Input from '../../../../../components/ui/Input';

export default function EditStoreScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/stores/${id}`);
        const s = res.data.data;
        setForm({
          name: s.name || '',
          code: s.code || '',
          phone: s.phone || '',
          email: s.email || '',
          currency: s.currency || 'NGN',
          taxRate: String(s.taxRate || 0),
          street: s.address?.street || '',
          city: s.address?.city || '',
          state: s.address?.state || '',
          country: s.address?.country || 'Nigeria',
          isActive: s.isActive !== false,
        });
      } catch {
        Alert.alert('Error', 'Failed to load store');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name.trim()) return Alert.alert('Missing info', 'Store name is required');
    setSaving(true);
    try {
      await api.put(`/stores/${id}`, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        currency: form.currency,
        taxRate: parseFloat(form.taxRate) || 0,
        address: {
          street: form.street.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          country: form.country.trim(),
        },
        isActive: form.isActive,
      });
      Alert.alert('Saved', 'Store updated', [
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
      <Screen header={<ScreenHeader title="Edit Store" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }

  return (
    <Screen
      header={<ScreenHeader title="Edit Store" showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Basic info</Text>

        <Input label="Store Name *" value={form.name} onChangeText={(v) => set('name', v)} />
        <Input
          label="Store Code"
          value={form.code}
          editable={false}
          helperText="Store code cannot be changed"
        />

        <Text style={styles.sectionTitle}>Contact</Text>
        <Input label="Phone" value={form.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" />
        <Input label="Email" value={form.email} onChangeText={(v) => set('email', v)} keyboardType="email-address" autoCapitalize="none" />

        <Text style={styles.sectionTitle}>Settings</Text>
        <Input label="Currency" value={form.currency} onChangeText={(v) => set('currency', v.toUpperCase())} autoCapitalize="characters" />
        <Input label="Tax Rate (%)" value={form.taxRate} onChangeText={(v) => set('taxRate', v)} keyboardType="decimal-pad" />

        <Text style={styles.sectionTitle}>Address</Text>
        <Input label="Street" value={form.street} onChangeText={(v) => set('street', v)} />
        <View style={styles.row}>
          <View style={styles.half}>
            <Input label="City" value={form.city} onChangeText={(v) => set('city', v)} />
          </View>
          <View style={styles.half}>
            <Input label="State" value={form.state} onChangeText={(v) => set('state', v)} />
          </View>
        </View>
        <Input label="Country" value={form.country} onChangeText={(v) => set('country', v)} />

        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Active</Text>
            <Text style={styles.switchHint}>
              Inactive stores are hidden from the app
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
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing[4],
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