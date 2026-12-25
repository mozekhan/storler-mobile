// app/(auth)/login.jsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  LogIn,
  Mail,
  Lock,
  Sparkles,
  Eye,
  EyeOff,
  ShieldCheck,
  QrCode,
  Store,
} from 'lucide-react-native';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import { colors, spacing, typography, radius, shadows } from '../../constants/tokens';
import StorlerLogo from '../../components/ui/StorlerLogo';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Silently warm up Render backend while user enters credentials
  useEffect(() => {
    api.get('/health', { timeout: 65000 }).catch(() => {});
  }, []);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await login(email.trim().toLowerCase(), password);
      if (!result.success) {
        setError(result.error || 'Invalid email or password.');
        return;
      }
      router.replace('/');
    } catch (err) {
      console.error('Login error:', err);
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      {/* Compact Primary Brand Header */}
      <View
        style={[
          styles.heroBanner,
          { paddingTop: Math.max(insets.top, 20) + 14 },
        ]}
      >
        <View style={styles.brandRow}>
          <StorlerLogo
            variant="icon"
            size={44}
            showWordmark
            subtitle="Smart Business & POS Workspace"
            theme="dark"
          />
        </View>

        <View style={styles.highlightsRow}>
          <View style={styles.highlightChip}>
            <Store size={12} color="#FFFFFF" />
            <Text style={styles.highlightText}>Multi-Store</Text>
          </View>
          <View style={styles.highlightChip}>
            <QrCode size={12} color="#FFFFFF" />
            <Text style={styles.highlightText}>QR Receipts</Text>
          </View>
          <View style={styles.highlightChip}>
            <ShieldCheck size={12} color="#FFFFFF" />
            <Text style={styles.highlightText}>Secure Sync</Text>
          </View>
        </View>
      </View>

      {/* Main Centered Form — Scrollable when keyboard opens on small screens */}
      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            styles.content,
            { flexGrow: 1, paddingBottom: Math.max(insets.bottom, 14) + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subheading}>
              Sign in with your business or staff credentials to access your store.
            </Text>

            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email address</Text>
              <View style={styles.inputWrap}>
                <Mail size={16} color={colors.gray[400]} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@company.com"
                  placeholderTextColor={colors.gray[400]}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Password</Text>
                <TouchableOpacity
                  onPress={() => router.push('/(auth)/forgot-password')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.inputWrap}>
                <Lock size={16} color={colors.gray[400]} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.gray[400]}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={17} color={colors.gray[400]} />
                  ) : (
                    <Eye size={17} color={colors.gray[400]} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <LogIn size={17} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Sign In</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.noteBox}>
              <ShieldCheck size={14} color={colors.primary} />
              <Text style={styles.noteText}>
                Staff members: use the email and password provided by your store admin.
              </Text>
            </View>
          </View>

          {/* Footer Link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>New to Storler? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
              <Text style={styles.footerLink}>Create free account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  heroBanner: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 22,
    fontWeight: typography.weight.bold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  brandTag: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 1,
  },
  highlightsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  highlightText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
    color: '#FFFFFF',
  },

  body: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.gray[100],
    ...shadows.md,
  },
  heading: {
    fontSize: 21,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  subheading: {
    fontSize: 12.5,
    color: colors.gray[500],
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 18,
  },
  errorBanner: {
    backgroundColor: colors.errorSoft,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.error + '35',
  },
  errorText: {
    color: colors.errorDark || colors.error,
    fontSize: 12.5,
    fontWeight: typography.weight.medium,
  },
  fieldGroup: { marginBottom: 13 },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 12.5,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    marginBottom: 6,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: typography.weight.semibold,
    color: colors.primary,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 12,
    backgroundColor: colors.gray[50],
    paddingHorizontal: 12,
  },
  inputIcon: { marginRight: 9 },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.gray[900],
  },
  eyeBtn: { padding: 4 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.primary,
    marginTop: 4,
    ...shadows.sm,
  },
  primaryBtnDisabled: { opacity: 0.65 },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: typography.weight.bold,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
  },
  noteText: {
    flex: 1,
    fontSize: 11.5,
    color: colors.primaryDark || colors.primary,
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
  },
  footerText: { fontSize: 13.5, color: colors.gray[500] },
  footerLink: {
    fontSize: 13.5,
    color: colors.primary,
    fontWeight: typography.weight.bold,
  },
});
