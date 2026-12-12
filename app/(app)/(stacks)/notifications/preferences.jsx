import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  ShieldAlert,
  Save,
  RefreshCw,
  AlertCircle,
  Bell,
} from 'lucide-react-native';
import NotificationService from '../../../../services/notificationService';
import { registerForPushNotifications } from '../../../../services/pushNotificationService';
import { colors, spacing, typography, radius } from '../../../../constants/tokens';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import StorlerLoader from '../../../../components/ui/StorlerLoader';

const CATEGORIES = [
  { key: 'accountUpdates', label: 'Account Updates', sub: 'Profile, role & business membership updates' },
  { key: 'businessActivities', label: 'Large Sales & Business Alerts', sub: 'High-value sales, overrides & operational alerts' },
  { key: 'salesSummaries', label: 'Sales Summaries', sub: 'Daily and periodic sales performance summaries' },
  { key: 'inventory', label: 'Inventory & Low Stock', sub: 'Low-stock alerts, stock adjustments & releases' },
  { key: 'staffActivities', label: 'Staff & Approval Requests', sub: 'Price override approvals & team activity' },
  { key: 'billing', label: 'Subscription & Billing', sub: 'Renewals, invoices, trials & plan reminders' },
  { key: 'platformAnnouncements', label: 'Platform Announcements', sub: 'Maintenance notices & important platform news' },
  { key: 'productUpdates', label: 'Product Updates', sub: 'New Storler features and improvements' },
  { key: 'promotions', label: 'Promotional Offers (Marketing)', sub: 'Special offers and discounts' },
  { key: 'newsletters', label: 'Newsletters (Marketing)', sub: 'Business tips and monthly digest' },
];

const DEFAULT_PREFERENCES = {
  channelPreferences: {
    emailEnabled: true,
    inAppEnabled: true,
    pushEnabled: true,
  },
  categoryPreferences: {
    accountUpdates: { email: true, inApp: true, push: true },
    businessActivities: { email: true, inApp: true, push: true },
    salesSummaries: { email: true, inApp: true, push: false },
    inventory: { email: true, inApp: true, push: true },
    staffActivities: { email: true, inApp: true, push: true },
    billing: { email: true, inApp: true, push: true },
    platformAnnouncements: { email: true, inApp: true, push: false },
    productUpdates: { email: true, inApp: true, push: false },
    promotions: { email: false, inApp: false, push: false },
    newsletters: { email: false, inApp: false, push: false },
  },
  marketingConsent: {
    granted: false,
  },
};

function normalizePreferences(raw) {
  const data = raw || {};
  return {
    ...DEFAULT_PREFERENCES,
    ...data,
    channelPreferences: {
      ...DEFAULT_PREFERENCES.channelPreferences,
      ...(data.channelPreferences || {}),
    },
    categoryPreferences: {
      ...DEFAULT_PREFERENCES.categoryPreferences,
      ...(data.categoryPreferences || {}),
    },
    marketingConsent: {
      ...DEFAULT_PREFERENCES.marketingConsent,
      ...(data.marketingConsent || {}),
    },
  };
}

export default function MobileNotificationPreferencesScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [pref, setPref] = useState(null);

  const loadPreferences = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await NotificationService.getPreferences();
      setPref(normalizePreferences(data));
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to load notification preferences. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPreferences();
  }, [loadPreferences]);

  const handleSave = async () => {
    if (!pref) return;
    setSaving(true);
    try {
      const updated = await NotificationService.updatePreferences({
        categoryPreferences: pref.categoryPreferences,
        channelPreferences: pref.channelPreferences,
        marketingConsent: pref.marketingConsent,
      });
      if (updated) {
        setPref(normalizePreferences(updated));
      }
      if (pref.channelPreferences?.pushEnabled !== false) {
        registerForPushNotifications().catch(() => {});
      }
      Alert.alert('Saved', 'Your notification preferences have been updated.');
      router.back();
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err?.response?.data?.message || err?.message || 'Failed to save preferences',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Always visible header so user is never trapped */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={colors.gray[800]} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Notification Preferences</Text>
          <Text style={styles.sub}>Manage push, email, in-app &amp; marketing consent</Text>
        </View>
      </View>

      {loading ? (
        <StorlerLoader message="Loading notification preferences…" />
      ) : error || !pref ? (
        <View style={styles.errorWrap}>
          <Card style={styles.errorCard}>
            <AlertCircle size={32} color={colors.error || '#EF4444'} />
            <Text style={styles.errorTitle}>Could not load preferences</Text>
            <Text style={styles.errorMsg}>
              {error || 'Notification preferences are temporarily unavailable.'}
            </Text>
            <Button
              variant="primary"
              onPress={loadPreferences}
              icon={<RefreshCw size={15} color={colors.white} />}
              style={{ marginTop: 12 }}
            >
              Retry
            </Button>
          </Card>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.noticeBox}>
            <ShieldAlert size={16} color={colors.primary} />
            <Text style={styles.noticeText}>
              Security alerts, password resets, and legally required notices remain active and cannot be disabled.
            </Text>
          </View>

          {/* Delivery Channels */}
          <Card style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <Bell size={15} color={colors.primary} />
              <Text style={styles.sectionTitle}>Delivery Channels</Text>
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.rowLabel}>Mobile Push Notifications</Text>
                <Text style={styles.rowSub}>Receive real-time alerts on this device</Text>
              </View>
              <Switch
                value={pref.channelPreferences?.pushEnabled !== false}
                onValueChange={(v) =>
                  setPref({
                    ...pref,
                    channelPreferences: { ...(pref.channelPreferences || {}), pushEnabled: v },
                  })
                }
              />
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.rowLabel}>Email Notifications</Text>
                <Text style={styles.rowSub}>Receive important summaries &amp; alerts by email</Text>
              </View>
              <Switch
                value={pref.channelPreferences?.emailEnabled !== false}
                onValueChange={(v) =>
                  setPref({
                    ...pref,
                    channelPreferences: { ...(pref.channelPreferences || {}), emailEnabled: v },
                  })
                }
              />
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.rowLabel}>In-App Notifications</Text>
                <Text style={styles.rowSub}>Show badges &amp; alerts inside the notification bell</Text>
              </View>
              <Switch
                value={pref.channelPreferences?.inAppEnabled !== false}
                onValueChange={(v) =>
                  setPref({
                    ...pref,
                    channelPreferences: { ...(pref.channelPreferences || {}), inAppEnabled: v },
                  })
                }
              />
            </View>
          </Card>

          {/* Notification Categories */}
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Notification Categories</Text>
            {CATEGORIES.map((c) => {
              const val = pref.categoryPreferences?.[c.key] || {
                email: true,
                inApp: true,
                push: true,
              };
              const isEnabled = Boolean(val.email || val.inApp || val.push);
              return (
                <View key={c.key} style={styles.row}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.rowLabel}>{c.label}</Text>
                    <Text style={styles.rowSub}>{c.sub}</Text>
                  </View>
                  <Switch
                    value={isEnabled}
                    onValueChange={(v) =>
                      setPref({
                        ...pref,
                        categoryPreferences: {
                          ...(pref.categoryPreferences || {}),
                          [c.key]: { email: v, inApp: v, push: v },
                        },
                      })
                    }
                  />
                </View>
              );
            })}
          </Card>

          {/* Marketing Consent */}
          <Card style={styles.card}>
            <View style={[styles.row, { borderTopWidth: 0, paddingVertical: 4 }]}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.rowLabel}>Marketing &amp; Newsletter Opt-In</Text>
                <Text style={styles.rowSub}>
                  Receive business tips, product updates, and promotional offers
                </Text>
              </View>
              <Switch
                value={Boolean(pref.marketingConsent?.granted)}
                onValueChange={(v) =>
                  setPref({
                    ...pref,
                    marketingConsent: { ...(pref.marketingConsent || {}), granted: v },
                    categoryPreferences: {
                      ...(pref.categoryPreferences || {}),
                      promotions: { email: v, inApp: v, push: v },
                      newsletters: { email: v, inApp: v, push: v },
                    },
                  })
                }
              />
            </View>
          </Card>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={saving}
            onPress={handleSave}
            icon={<Save size={16} color={colors.white} />}
          >
            Save Preferences
          </Button>
        </ScrollView>
      )}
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
  content: { padding: spacing[4], gap: spacing[3], paddingBottom: 40 },
  errorWrap: { flex: 1, justifyContent: 'center', padding: spacing[4] },
  errorCard: { padding: spacing[6], alignItems: 'center', gap: 8 },
  errorTitle: { fontSize: 16, fontWeight: '700', color: colors.gray[900], marginTop: 4 },
  errorMsg: { fontSize: 13, color: colors.gray[500], textAlign: 'center', lineHeight: 19 },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  noticeText: { flex: 1, fontSize: 12, color: colors.primaryDark, lineHeight: 17 },
  card: { padding: spacing[4] },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: colors.gray[900], marginBottom: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  rowLabel: { fontSize: 13, fontWeight: '600', color: colors.gray[800] },
  rowSub: { fontSize: 11, color: colors.gray[500], marginTop: 2, lineHeight: 15 },
});
