// app/(app)/(stacks)/account-deletion/index.jsx
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import {
  AlertTriangle,
  Trash2,
  ShieldAlert,
  CheckCircle2,
  Lock,
  Building2,
  CreditCard,
  FileText,
  Clock,
  XCircle,
} from 'lucide-react-native';
import api from '../../../../services/api';
import { colors, spacing, radius, shadows } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Button from '../../../../components/ui/Button';
import StorlerLoader from '../../../../components/ui/StorlerLoader';
import { getUserFriendlyErrorMessage } from '../../../../utils/errorNormalizer';

export default function AccountDeletionScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusData, setStatusData] = useState(null);
  const [error, setError] = useState('');

  // Multi-step state: 1 = Explain & Review Impact, 2 = Re-authenticate & Confirm, 3 = Submitted
  const [step, setStep] = useState(1);
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadStatus = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/v1/account-deletion/me/status');
      setStatusData(res.data?.data || null);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err, 'Could not load account deletion details.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const onRefresh = () => {
    setRefreshing(true);
    loadStatus();
  };

  const handleSubmit = async () => {
    setSubmitError('');
    if (!confirmed) {
      setSubmitError('Please check the confirmation box before submitting your deletion request.');
      return;
    }
    if (!password.trim()) {
      setSubmitError('Please re-enter your current password to verify your identity.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/v1/account-deletion/me', {
        password,
        reason: reason.trim() || undefined,
        source: 'MOBILE_APP',
      });
      setPassword('');
      setReason('');
      setConfirmed(false);
      setStep(3);
      await loadStatus();
    } catch (err) {
      setSubmitError(
        getUserFriendlyErrorMessage(
          err,
          'Could not submit your deletion request. Please verify your password and try again.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = () => {
    Alert.alert(
      'Cancel Deletion Request?',
      'Your account will remain active and no data will be deleted.',
      [
        { text: 'Keep Request', style: 'cancel' },
        {
          text: 'Cancel Request',
          onPress: async () => {
            setCancelling(true);
            try {
              await api.post('/v1/account-deletion/me/cancel', {
                reason: 'Cancelled by user in mobile app',
              });
              Alert.alert('Request Cancelled', 'Your account deletion request has been cancelled.');
              setStep(1);
              await loadStatus();
            } catch (err) {
              Alert.alert(
                'Unable to Cancel',
                getUserFriendlyErrorMessage(err, 'Could not cancel your request right now.'),
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ],
    );
  };

  const activeReq = statusData?.activeRequest;
  const hasOpenRequest =
    activeReq &&
    ['REQUESTED', 'PENDING_VERIFICATION', 'VERIFIED', 'APPROVED', 'PROCESSING'].includes(
      activeReq.status,
    );
  const impact = statusData?.impact;
  const policy = statusData?.retentionPolicy;

  return (
    <Screen header={<ScreenHeader title="Delete Account" showBack />}>
      {loading ? (
        <StorlerLoader message="Reviewing your account & data impact…" />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* EXISTING OPEN REQUEST VIEW */}
          {hasOpenRequest ? (
            <View style={styles.statusCard}>
              <View style={styles.statusHeader}>
                <CheckCircle2 size={24} color="#5B4FE9" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusTitle}>Account Deletion Request Active</Text>
                  <Text style={styles.statusSubtitle}>
                    We have emailed you a confirmation with your tracking reference.
                  </Text>
                </View>
              </View>

              <View style={styles.refBox}>
                <Text style={styles.refLabel}>REQUEST REFERENCE</Text>
                <Text style={styles.refValue}>{activeReq.reference}</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusBadgeText}>Status: {activeReq.status}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Clock size={15} color={colors.gray[600]} />
                <Text style={styles.infoRowText}>
                  Expected processing: within {policy?.processingWindowDays || 7} business days.
                </Text>
              </View>

              {statusData?.canCancel && (
                <Button
                  variant="outline"
                  fullWidth
                  loading={cancelling}
                  onPress={handleCancelRequest}
                  style={{ marginTop: spacing[4] }}
                >
                  Cancel Deletion Request
                </Button>
              )}
            </View>
          ) : step === 1 ? (
            /* STEP 1: EXPLANATION + LIVE IMPACT SUMMARY */
            <View style={{ gap: 14 }}>
              <View style={styles.warningHero}>
                <View style={styles.warningHeroIcon}>
                  <ShieldAlert size={22} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.warningHeroTitle}>Permanent Account Deletion</Text>
                  <Text style={styles.warningHeroDesc}>
                    Requesting deletion permanently removes your personal credentials, profile
                    details, and app access once processed. Review the impact summary below before
                    continuing.
                  </Text>
                </View>
              </View>

              {/* Personal & Multi-Tenant Business Impact */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Building2 size={17} color="#5B4FE9" />
                  <Text style={styles.cardTitle}>Your Account &amp; Business Impact</Text>
                </View>

                <Text style={styles.metaText}>
                  Account Role Type:{' '}
                  <Text style={styles.metaBold}>
                    {impact?.accountType === 'BUSINESS_OWNER'
                      ? 'Business Owner'
                      : impact?.accountType === 'STAFF'
                        ? 'Staff Member'
                        : 'Individual User'}
                  </Text>
                </Text>

                {impact?.ownedBusinesses?.length > 0 && (
                  <View style={styles.subList}>
                    <Text style={styles.subListTitle}>Owned Businesses:</Text>
                    {impact.ownedBusinesses.map((b) => (
                      <View key={b.businessId} style={styles.bulletItem}>
                        <Text style={styles.bulletText}>
                          • {b.businessName} ({b.storeCount} store{b.storeCount === 1 ? '' : 's'})
                          {b.otherOwnerCount > 0
                            ? ' — Shared ownership will be preserved for other co-owners.'
                            : b.otherActiveStaffCount > 0
                              ? ' — Contains active staff; transfer ownership if you want operations to continue.'
                              : ' — Sole-owner business; financial records will be retained under law.'}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {impact?.staffBusinesses?.length > 0 && (
                  <View style={styles.subList}>
                    <Text style={styles.subListTitle}>Staff Memberships:</Text>
                    <Text style={styles.bulletText}>
                      Your staff access to {impact.staffBusinesses.length} business(es) will be
                      revoked while preserving the business&apos;s operational records.
                    </Text>
                  </View>
                )}

                {Number(impact?.pendingObligationsCount) > 0 && (
                  <View style={styles.amberNotice}>
                    <AlertTriangle size={15} color="#B45309" />
                    <Text style={styles.amberNoticeText}>
                      {impact.pendingObligationsCount} pending/unpaid transaction(s) exist on your
                      business account. Financial records remain retained for accounting compliance.
                    </Text>
                  </View>
                )}
              </View>

              {/* Active Subscriptions */}
              {impact?.activeSubscriptions?.length > 0 && (
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <CreditCard size={17} color="#D97706" />
                    <Text style={styles.cardTitle}>Active Subscriptions</Text>
                  </View>
                  {impact.activeSubscriptions.map((sub, idx) => (
                    <View key={idx} style={styles.subItem}>
                      <Text style={styles.metaBold}>
                        {sub.businessName} — {sub.planCode} ({sub.billingPeriod})
                      </Text>
                      <Text style={styles.bulletText}>{sub.cancellationInstructions}</Text>
                    </View>
                  ))}
                </View>
              )}

              {/* Data Categories (Deleted / Anonymized / Retained) */}
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <FileText size={17} color="#059669" />
                  <Text style={styles.cardTitle}>What Happens to Your Data</Text>
                </View>

                <Text style={styles.catTitle}>Permanently Deleted</Text>
                {(policy?.categories?.deleted || []).map((item, i) => (
                  <Text key={`d-${i}`} style={styles.bulletText}>
                    • {item}
                  </Text>
                ))}

                <Text style={[styles.catTitle, { marginTop: 10 }]}>Anonymized</Text>
                {(policy?.categories?.anonymized || []).map((item, i) => (
                  <Text key={`a-${i}`} style={styles.bulletText}>
                    • {item}
                  </Text>
                ))}

                <Text style={[styles.catTitle, { marginTop: 10 }]}>
                  Retained for Legal &amp; Financial Compliance
                </Text>
                {(policy?.categories?.retained || []).map((item, i) => (
                  <Text key={`r-${i}`} style={styles.bulletText}>
                    • {item.category}: {item.retentionPeriod}
                  </Text>
                ))}
              </View>

              <Button variant="primary" fullWidth onPress={() => setStep(2)}>
                Continue to Identity Verification
              </Button>
            </View>
          ) : (
            /* STEP 2: RE-AUTHENTICATION & FINAL CONFIRMATION */
            <View style={{ gap: 14 }}>
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Lock size={17} color="#DC2626" />
                  <Text style={styles.cardTitle}>Confirm Your Identity</Text>
                </View>
                <Text style={styles.bulletText}>
                  Re-enter your current Storler password to verify ownership of this account and
                  submit your deletion request.
                </Text>

                {submitError ? (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{submitError}</Text>
                  </View>
                ) : null}

                <Text style={styles.inputLabel}>Current Password *</Text>
                <TextInput
                  style={styles.input}
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your current password"
                  placeholderTextColor={colors.gray[400]}
                />

                <Text style={styles.inputLabel}>Reason for Leaving (Optional)</Text>
                <TextInput
                  style={[styles.input, { minHeight: 76, textAlignVertical: 'top' }]}
                  multiline
                  maxLength={500}
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Tell us why you are deleting your account (optional)"
                  placeholderTextColor={colors.gray[400]}
                />

                <TouchableOpacity
                  style={styles.checkboxRow}
                  onPress={() => setConfirmed((v) => !v)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.checkboxBox, confirmed && styles.checkboxBoxChecked]}>
                    {confirmed && <CheckCircle2 size={14} color="#FFFFFF" />}
                  </View>
                  <Text style={styles.checkboxText}>
                    I understand that requesting account deletion may permanently remove my account
                    and associated personal information, subject to applicable legal retention
                    requirements.
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[styles.dangerSubmitBtn, submitting && { opacity: 0.65 }]}
                disabled={submitting}
                onPress={handleSubmit}
                activeOpacity={0.85}
              >
                <Trash2 size={16} color="#FFFFFF" />
                <Text style={styles.dangerSubmitText}>
                  {submitting ? 'Submitting Request…' : 'Submit Account Deletion Request'}
                </Text>
              </TouchableOpacity>

              <Button variant="outline" fullWidth onPress={() => setStep(1)} disabled={submitting}>
                Back to Impact Summary
              </Button>
            </View>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[10] },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 12,
  },
  errorText: { fontSize: 12.5, fontWeight: '600', color: '#B91C1C' },
  warningHero: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: radius.xl,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  warningHeroIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningHeroTitle: { fontSize: 16, fontWeight: '800', color: '#991B1B' },
  warningHeroDesc: { fontSize: 12.5, color: '#7F1D1D', marginTop: 3, lineHeight: 18 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.gray[200],
    ...shadows.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.gray[900] },
  metaText: { fontSize: 13, color: colors.gray[700], marginBottom: 6 },
  metaBold: { fontWeight: '800', color: colors.gray[900], fontSize: 13 },
  subList: { marginTop: 8, gap: 4 },
  subListTitle: { fontSize: 12, fontWeight: '800', color: colors.gray[700] },
  bulletItem: { marginTop: 2 },
  bulletText: { fontSize: 12.5, color: colors.gray[600], lineHeight: 18, marginTop: 2 },
  amberNotice: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
  },
  amberNoticeText: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 17 },
  subItem: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  catTitle: { fontSize: 12, fontWeight: '800', color: colors.gray[800], marginBottom: 3 },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.gray[800],
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.gray[900],
    backgroundColor: colors.white,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 14,
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.gray[400],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxBoxChecked: {
    backgroundColor: '#5B4FE9',
    borderColor: '#5B4FE9',
  },
  checkboxText: { flex: 1, fontSize: 12, color: colors.gray[800], lineHeight: 18 },
  dangerSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#DC2626',
    borderRadius: radius.lg,
    paddingVertical: 14,
  },
  dangerSubmitText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  statusCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    borderWidth: 1,
    borderColor: '#C7D2FE',
    ...shadows.sm,
  },
  statusHeader: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  statusTitle: { fontSize: 17, fontWeight: '900', color: colors.gray[900] },
  statusSubtitle: { fontSize: 12.5, color: colors.gray[600], marginTop: 2 },
  refBox: {
    marginTop: 16,
    backgroundColor: '#EEF2FF',
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  refLabel: { fontSize: 10.5, fontWeight: '800', color: '#5B4FE9', letterSpacing: 0.7 },
  refValue: { fontSize: 20, fontWeight: '900', color: colors.gray[900], marginTop: 4 },
  statusBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: '#5B4FE9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  infoRowText: { fontSize: 12.5, color: colors.gray[700], flex: 1 },
});
