import React, { useState, useEffect } from 'react';
import StorlerLoader from '../../components/ui/StorlerLoader';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Building2,
  Store,
  Globe,
  Clock,
  Percent,
  Sliders,
  CreditCard,
  Users,
  ShieldCheck,
  Lock,
  ChevronRight,
  Save,
  Check,
} from 'lucide-react-native';
import { useAuth } from '../../hooks/useAuth';
import { useBusiness } from '../../hooks/useBusiness';
import api from '../../services/api';
import {
  colors,
  spacing,
  typography,
  radius,
  shadows,
} from '../../constants/tokens';
import Screen from '../../components/ui/Screen';
import ScreenHeader from '../../components/ui/ScreenHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'GHS', 'KES', 'ZAR'];
const TIMEZONES = [
  'Africa/Lagos',
  'UTC',
  'Africa/Accra',
  'Africa/Nairobi',
  'Europe/London',
  'America/New_York',
];

export default function SystemSettings() {
  const router = useRouter();
  const { currentStore, refreshUser } = useAuth();
  const { activeBusiness, refresh: refreshBusiness } = useBusiness();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [bizForm, setBizForm] = useState({
    name: '',
    currency: 'NGN',
    timezone: 'Africa/Lagos',
    phone: '',
    email: '',
  });

  const [storeForm, setStoreForm] = useState({
    taxRate: '0',
    phone: '',
    email: '',
  });

  useEffect(() => {
    if (activeBusiness) {
      setBizForm({
        name: activeBusiness.name || '',
        currency: activeBusiness.currency || 'NGN',
        timezone: activeBusiness.timezone || 'Africa/Lagos',
        phone: activeBusiness.phone || '',
        email: activeBusiness.email || '',
      });
    }
    if (currentStore) {
      setStoreForm({
        taxRate: String(currentStore.taxRate ?? 0),
        phone: currentStore.phone || '',
        email: currentStore.email || '',
      });
    }
    setLoading(false);
  }, [activeBusiness, currentStore]);

  const handleSave = async () => {
    if (!activeBusiness?._id) {
      Alert.alert('No Business', 'Select an active business first.');
      return;
    }
    if (!bizForm.name.trim()) {
      Alert.alert('Validation', 'Business name is required.');
      return;
    }

    const taxNum = parseFloat(storeForm.taxRate);
    if (storeForm.taxRate !== '' && (isNaN(taxNum) || taxNum < 0 || taxNum > 100)) {
      Alert.alert('Validation', 'Tax rate must be between 0 and 100%.');
      return;
    }

    setSaving(true);
    try {
      await api.put(`/businesses/${activeBusiness._id}`, {
        name: bizForm.name.trim(),
        currency: bizForm.currency,
        timezone: bizForm.timezone,
        phone: bizForm.phone.trim() || undefined,
        email: bizForm.email.trim() || undefined,
      });

      if (currentStore?._id) {
        await api.put(`/stores/${currentStore._id}`, {
          taxRate: isNaN(taxNum) ? 0 : taxNum,
          phone: storeForm.phone.trim() || undefined,
          email: storeForm.email.trim() || undefined,
        });
      }

      await Promise.allSettled([
        refreshBusiness?.(),
        refreshUser?.(),
      ]);

      Alert.alert('Saved', 'Business and store settings updated successfully.');
    } catch (err) {
      Alert.alert(
        'Error',
        err?.response?.data?.message || 'Failed to save settings.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen header={<ScreenHeader title="Business Settings" showBack />}>
        <View style={styles.center}>
          <StorlerLoader />
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      scroll={false}
      padded={false}
      header={<ScreenHeader title="Business Settings" showBack />}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Business Profile & Regional */}
        <Text style={styles.sectionHeading}>BUSINESS PROFILE & LOCALE</Text>
        <Card style={[styles.card, shadows.sm]}>
          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Building2 size={15} color={colors.primary} />
              <Text style={styles.label}>Business Name</Text>
            </View>
            <TextInput
              style={styles.input}
              value={bizForm.name}
              onChangeText={(v) => setBizForm((f) => ({ ...f, name: v }))}
              placeholder="Your registered business name"
              placeholderTextColor={colors.gray[400]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Globe size={15} color={colors.primary} />
              <Text style={styles.label}>Default Currency</Text>
            </View>
            <View style={styles.chipWrap}>
              {CURRENCIES.map((cur) => {
                const active = bizForm.currency === cur;
                return (
                  <TouchableOpacity
                    key={cur}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setBizForm((f) => ({ ...f, currency: cur }))}
                  >
                    {active && <Check size={12} color={colors.white} />}
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cur}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Clock size={15} color={colors.primary} />
              <Text style={styles.label}>Business Timezone</Text>
            </View>
            <View style={styles.chipWrap}>
              {TIMEZONES.map((tz) => {
                const active = bizForm.timezone === tz;
                return (
                  <TouchableOpacity
                    key={tz}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setBizForm((f) => ({ ...f, timezone: tz }))}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {tz}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.rowFields}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Contact Phone</Text>
              <TextInput
                style={styles.input}
                value={bizForm.phone}
                onChangeText={(v) => setBizForm((f) => ({ ...f, phone: v }))}
                placeholder="+234…"
                keyboardType="phone-pad"
                placeholderTextColor={colors.gray[400]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Contact Email</Text>
              <TextInput
                style={styles.input}
                value={bizForm.email}
                onChangeText={(v) => setBizForm((f) => ({ ...f, email: v }))}
                placeholder="info@company.com"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor={colors.gray[400]}
              />
            </View>
          </View>
        </Card>

        {/* Active Store Settings */}
        {currentStore && (
          <>
            <Text style={styles.sectionHeading}>
              ACTIVE STORE ({currentStore.name?.toUpperCase()})
            </Text>
            <Card style={[styles.card, shadows.sm]}>
              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Percent size={15} color={colors.success} />
                  <Text style={styles.label}>Default Store Tax / VAT Rate (%)</Text>
                </View>
                <TextInput
                  style={styles.input}
                  value={storeForm.taxRate}
                  onChangeText={(v) => setStoreForm((f) => ({ ...f, taxRate: v }))}
                  placeholder="e.g. 7.5"
                  keyboardType="decimal-pad"
                  placeholderTextColor={colors.gray[400]}
                />
              </View>

              <View style={styles.rowFields}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Store Phone</Text>
                  <TextInput
                    style={styles.input}
                    value={storeForm.phone}
                    onChangeText={(v) => setStoreForm((f) => ({ ...f, phone: v }))}
                    placeholder="Branch phone"
                    keyboardType="phone-pad"
                    placeholderTextColor={colors.gray[400]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Store Email</Text>
                  <TextInput
                    style={styles.input}
                    value={storeForm.email}
                    onChangeText={(v) => setStoreForm((f) => ({ ...f, email: v }))}
                    placeholder="branch@company.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholderTextColor={colors.gray[400]}
                  />
                </View>
              </View>
            </Card>
          </>
        )}

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          icon={<Save size={18} color={colors.white} />}
          onPress={handleSave}
          style={{ marginBottom: spacing[5] }}
        >
          Save Settings
        </Button>

        {/* Real Configuration Shortcuts */}
        <Text style={styles.sectionHeading}>WORKSPACE & ADMINISTRATION</Text>
        <Card style={[styles.menuCard, shadows.sm]}>
          {[
            {
              icon: Sliders,
              color: colors.primary,
              title: 'Product & Pricing Custom Fields',
              subtitle: 'Configure custom attributes and price tiers',
              route: '/product-fields',
            },
            {
              icon: CreditCard,
              color: colors.success,
              title: 'Subscription & Plan Limits',
              subtitle: 'View current plan, usage, and upgrade options',
              route: '/subscription',
            },
            {
              icon: Store,
              color: '#0284C7',
              title: 'Manage Stores',
              subtitle: 'Add branches, edit addresses, and view store stats',
              route: '/(admin)/stores',
            },
            {
              icon: Users,
              color: '#7C3AED',
              title: 'Staff & Role Permissions',
              subtitle: 'Manage team accounts and business RBAC roles',
              route: '/(admin)/staff',
            },
            {
              icon: ShieldCheck,
              color: colors.warning,
              title: 'System Integrity Check',
              subtitle: 'Verify inventory, payment, and ledger consistency',
              route: '/(admin)/system/integrity',
            },
            {
              icon: Lock,
              color: colors.error,
              title: 'Change Account Password',
              subtitle: 'Update your login password securely',
              route: '/(auth)/change-password',
            },
          ].map((item, idx, arr) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity
                key={item.title}
                style={[styles.menuRow, idx < arr.length - 1 && styles.menuRowBorder]}
                onPress={() => router.push(item.route)}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIcon, { backgroundColor: item.color + '18' }]}>
                  <Icon size={18} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuTitle}>{item.title}</Text>
                  <Text style={styles.menuSub}>{item.subtitle}</Text>
                </View>
                <ChevronRight size={18} color={colors.gray[400]} />
              </TouchableOpacity>
            );
          })}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  sectionHeading: {
    fontSize: 11,
    fontWeight: typography.weight.bold,
    color: colors.gray[500],
    letterSpacing: 0.7,
    marginBottom: spacing[2],
    marginLeft: spacing[1],
  },
  card: {
    padding: spacing[4],
    marginBottom: spacing[4],
  },
  fieldGroup: {
    marginBottom: spacing[4],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  label: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    marginBottom: spacing[1],
  },
  input: {
    backgroundColor: colors.gray[50],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2] + 2,
    fontSize: typography.size.sm,
    color: colors.gray[900],
  },
  rowFields: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1] + 2,
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
  },
  chipTextActive: {
    color: colors.white,
  },
  menuCard: {
    padding: 0,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[4],
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  menuSub: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
});
