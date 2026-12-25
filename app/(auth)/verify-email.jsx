import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  MailCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Send,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react-native';
import api from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { colors, spacing, radius } from '../../constants/tokens';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const token = typeof params?.token === 'string' ? params.token.trim() : '';
  const { user, refreshUser } = useAuth();

  // Token mode (deep link) vs Status/Resend mode (opened from profile/banner)
  const [mode, setMode] = useState(token ? 'token_ready' : 'status');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(
    token
      ? 'Tap the button below to confirm and verify your Storler email address.'
      : '',
  );
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [statusData, setStatusData] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const loadStatus = useCallback(async () => {
    if (token) return;
    try {
      setBusy(true);
      const res = await api.get('/auth/verification-status');
      const d = res.data?.data || null;
      setStatusData(d);
      if (d?.retryAfterSeconds > 0) setCooldown(d.retryAfterSeconds);
      if (d?.emailVerified) {
        setVerifiedEmail(d.email || user?.email || '');
        setMode('success');
        if (typeof refreshUser === 'function') refreshUser().catch(() => {});
      }
    } catch (_) {
      // Unauthenticated or transient error — keep current state
    } finally {
      setBusy(false);
    }
  }, [token, user?.email, refreshUser]);

  useEffect(() => {
    if (!token) loadStatus();
  }, [token, loadStatus]);

  const handleConfirmToken = async () => {
    if (!token) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.post('/auth/verify-email', { token });
      setVerifiedEmail(res.data?.data?.email || '');
      setMessage(res.data?.message || 'Your email address has been verified.');
      setMode('success');
      if (typeof refreshUser === 'function') refreshUser().catch(() => {});
    } catch (err) {
      const code = err?.response?.data?.code;
      setMessage(
        err?.response?.data?.message ||
          'This verification link is invalid or has already been used.',
      );
      setMode(code === 'VERIFICATION_TOKEN_EXPIRED' ? 'expired' : 'invalid');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.post('/auth/resend-verification');
      if (res.data?.alreadyVerified) {
        setVerifiedEmail(res.data?.data?.email || user?.email || '');
        setMode('success');
        if (typeof refreshUser === 'function') refreshUser().catch(() => {});
        return;
      }
      setCooldown(res.data?.data?.cooldownSeconds || 60);
      setFeedback({
        type: 'success',
        text: res.data?.message || `Verification email sent to ${user?.email}.`,
      });
    } catch (err) {
      const retry = err?.response?.data?.retryAfterSeconds;
      if (retry) setCooldown(retry);
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || 'Could not send verification email right now.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/home'))}
        >
          <ArrowLeft size={20} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Email Verification</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          {mode === 'token_ready' && (
            <>
              <View style={[styles.iconWrap, { backgroundColor: '#EEF2FF' }]}>
                <MailCheck size={32} color="#4F46E5" />
              </View>
              <Text style={styles.title}>Confirm Your Email</Text>
              <Text style={styles.subtitle}>{message}</Text>
              <TouchableOpacity
                style={[styles.primaryBtn, busy && styles.disabledBtn]}
                onPress={handleConfirmToken}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <ShieldCheck size={18} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Confirm &amp; Verify Email</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}

          {mode === 'status' && (
            <>
              <View style={[styles.iconWrap, { backgroundColor: '#FEF3C7' }]}>
                <MailCheck size={32} color="#D97706" />
              </View>
              <Text style={styles.title}>Verify Your Email Address</Text>
              <Text style={styles.subtitle}>
                Confirm{' '}
                <Text style={styles.emailHighlight}>
                  {statusData?.pendingEmail || statusData?.email || user?.email || 'your email'}
                </Text>{' '}
                to protect account recovery, security notifications, and billing alerts.
              </Text>

              {feedback && (
                <View
                  style={[
                    styles.feedbackBox,
                    feedback.type === 'success' ? styles.feedbackSuccess : styles.feedbackError,
                  ]}
                >
                  <Text
                    style={[
                      styles.feedbackText,
                      { color: feedback.type === 'success' ? '#047857' : '#B91C1C' },
                    ]}
                  >
                    {feedback.text}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.primaryBtn, (busy || cooldown > 0) && styles.disabledBtn]}
                onPress={handleResend}
                disabled={busy || cooldown > 0}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Send size={16} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Send Verification Email'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={loadStatus}
                disabled={busy}
              >
                <RefreshCw size={15} color="#4F46E5" />
                <Text style={styles.secondaryBtnText}>I&apos;ve Verified — Refresh Status</Text>
              </TouchableOpacity>
            </>
          )}

          {mode === 'success' && (
            <>
              <View style={[styles.iconWrap, { backgroundColor: '#ECFDF5' }]}>
                <CheckCircle2 size={34} color="#059669" />
              </View>
              <Text style={styles.title}>Email Verified!</Text>
              <Text style={styles.subtitle}>
                {message || 'Your email address is verified and active.'}
              </Text>
              {verifiedEmail ? (
                <View style={styles.verifiedPill}>
                  <Text style={styles.verifiedPillText}>{verifiedEmail}</Text>
                </View>
              ) : null}
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() =>
                  router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)/home')
                }
              >
                <Text style={styles.primaryBtnText}>Continue to Storler</Text>
              </TouchableOpacity>
            </>
          )}

          {(mode === 'expired' || mode === 'invalid') && (
            <>
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: mode === 'expired' ? '#FEF3C7' : '#FEF2F2' },
                ]}
              >
                {mode === 'expired' ? (
                  <AlertTriangle size={32} color="#D97706" />
                ) : (
                  <XCircle size={32} color="#DC2626" />
                )}
              </View>
              <Text style={styles.title}>
                {mode === 'expired' ? 'Verification Link Expired' : 'Invalid Link'}
              </Text>
              <Text style={styles.subtitle}>{message}</Text>
              {user ? (
                <TouchableOpacity
                  style={[styles.primaryBtn, (busy || cooldown > 0) && styles.disabledBtn]}
                  onPress={handleResend}
                  disabled={busy || cooldown > 0}
                >
                  <Send size={16} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Send New Verification Email'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => router.replace('/(auth)/login')}
                >
                  <Text style={styles.primaryBtnText}>Sign In to Request New Link</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  content: {
    flexGrow: 1,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.xl || 20,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
  },
  emailHighlight: { fontWeight: '700', color: '#0F172A' },
  feedbackBox: {
    width: '100%',
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
  },
  feedbackSuccess: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0' },
  feedbackError: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  feedbackText: { fontSize: 12.5, fontWeight: '600', textAlign: 'center' },
  verifiedPill: {
    marginTop: 14,
    backgroundColor: '#ECFDF5',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  verifiedPillText: { fontSize: 12.5, fontWeight: '700', color: '#047857' },
  primaryBtn: {
    marginTop: 22,
    width: '100%',
    backgroundColor: colors?.primary || '#5145CD',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  disabledBtn: { opacity: 0.6 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' },
  secondaryBtn: {
    marginTop: 12,
    width: '100%',
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    backgroundColor: '#EEF2FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: { color: '#4F46E5', fontSize: 13.5, fontWeight: '700' },
});
