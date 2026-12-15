// app/(app)/(stacks)/stores/new.jsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Store } from 'lucide-react-native';
import api from '../../../services/api';
import { UsageLimitIndicator } from '../../../components/subscription';
import { getUserFriendlyErrorMessage, isUpgradeHandled } from '../../../utils/errorNormalizer';
import {
  colors, spacing, typography,
} from '../../../constants/tokens';
import Screen from '../../../components/ui/Screen';
import ScreenHeader from '../../../components/ui/ScreenHeader';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

export default function NewStoreScreen() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    phone: '',
    email: '',
    currency: 'NGN',
    taxRate: '7.5',
    street: '',
    city: '',
    state: '',
    country: 'Nigeria',
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const generateCode = (name) => {
    if (!name) return '';
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 1) return name.slice(0, 6).toUpperCase();
    return (words.map((w) => w[0]).join('') + words[0].slice(1, 3)).toUpperCase();
  };

  const save = async () => {
    if (!form.name.trim()) return Alert.alert('Missing info', 'Store name is required');
    if (!form.code.trim()) return Alert.alert('Missing info', 'Store code is required');
    setSaving(true);
    try {
      await api.post('/stores', {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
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
      });
      Alert.alert('Store created', '', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      if (!isUpgradeHandled(err)) {
        Alert.alert('Unable to Create Store', getUserFriendlyErrorMessage(err, 'Could not create store. Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      header={<ScreenHeader title="New Store" showBack />}
      keyboardAvoiding
    >
      <ScrollView contentContainerStyle={styles.content}>
        <UsageLimitIndicator limitKey="stores" label="Stores" returnTo="/(admin)/stores/new" />
        <Text style={styles.sectionTitle}>Basic info</Text>

        <Input
          label="Store Name *"
          value={form.name}
          onChangeText={(v) => {
            set('name', v);
            if (!form.code) set('code', generateCode(v));
          }}
          placeholder="e.g. Lagos Main Branch"
          autoCapitalize="words"
        />

        <Input
          label="Store Code *"
          value={form.code}
          onChangeText={(v) => set('code', v.toUpperCase())}
          placeholder="e.g. LAG-MAIN"
          autoCapitalize="characters"
          helperText="Short identifier for this store"
        />

        <Text style={styles.sectionTitle}>Contact</Text>

        <Input
          label="Phone"
          value={form.phone}
          onChangeText={(v) => set('phone', v)}
          keyboardType="phone-pad"
        />

        <Input
          label="Email"
          value={form.email}
          onChangeText={(v) => set('email', v)}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Text style={styles.sectionTitle}>Settings</Text>

        <Input
          label="Currency"
          value={form.currency}
          onChangeText={(v) => set('currency', v.toUpperCase())}
          placeholder="NGN"
          autoCapitalize="characters"
        />

        <Input
          label="Tax Rate (%)"
          value={form.taxRate}
          onChangeText={(v) => set('taxRate', v)}
          keyboardType="decimal-pad"
          placeholder="7.5"
        />

        <Text style={styles.sectionTitle}>Address</Text>

        <Input
          label="Street"
          value={form.street}
          onChangeText={(v) => set('street', v)}
          placeholder="14 Adeola Odeku Street"
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <Input
              label="City"
              value={form.city}
              onChangeText={(v) => set('city', v)}
              placeholder="Lagos"
            />
          </View>
          <View style={styles.half}>
            <Input
              label="State"
              value={form.state}
              onChangeText={(v) => set('state', v)}
              placeholder="Lagos"
            />
          </View>
        </View>

        <Input
          label="Country"
          value={form.country}
          onChangeText={(v) => set('country', v)}
        />

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={save}
          icon={<Store size={18} color={colors.white} />}
          style={{ marginTop: spacing[4] }}
        >
          Create Store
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
});