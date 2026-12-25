// app/(auth)/register.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
  ScrollView,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  UserPlus,
  ArrowLeft,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  Check,
} from 'lucide-react-native';
import { colors, spacing, typography, radius, shadows } from '../../constants/tokens';
import StorlerLogo from '../../components/ui/StorlerLogo';
import api from '../../services/api';
import useAuthStore from '../../stores/authStore';

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const PUBLIC_WEB_URL = (
    process.env.EXPO_PUBLIC_PUBLIC_WEB_URL || 'https://storler-public-web.vercel.app'
  ).replace(/\/$/, '');

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleRegister = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.password) {
      setError('Please fill in your name, email, and password.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/auth/register', {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        acceptedTerms: true,
        acceptedPrivacy: true,
      });
      const { user, accessToken, refreshToken } = res.data?.data || {};
      if (accessToken && user) {
        await useAuthStore.getState().setSession({
          user,
          accessToken,
          refreshToken,
          activeBusiness: null,
        });
      }
      router.replace('/(onboarding)/welcome');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      {/* Compact Primary Header with SINGLE back arrow */}
      <View
        style={[
          styles.heroBanner,
          { paddingTop: Math.max(insets.top, 20) + 10 },
        ]}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={19} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>Create your account</Text>
            <Text style={styles.heroSub}>
              Free forever plan · Set up your store in 2 mins
            </Text>
          </View>
          <StorlerLogo variant="icon" size={34} showWordmark={false} theme="dark" />
        </View>
      </View>

      {/* Main Compact Form */}
      <KeyboardAvoidingView
        style={styles.body}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 12 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* First & Last Name */}
            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={styles.label}>First Name *</Text>
                <View style={styles.inputWrap}>
                  <User size={15} color={colors.gray[400]} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={form.firstName}
                    onChangeText={(v) => set('firstName', v)}
                    placeholder="Jane"
                    placeholderTextColor={colors.gray[400]}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={styles.half}>
                <Text style={styles.label}>Last Name *</Text>
                <View style={styles.inputWrap}>
                  <User size={15} color={colors.gray[400]} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={form.lastName}
                    onChangeText={(v) => set('lastName', v)}
                    placeholder="Doe"
                    placeholderTextColor={colors.gray[400]}
                    autoCapitalize="words"
                  />
                </View>
              </View>
            </View>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email address *</Text>
              <View style={styles.inputWrap}>
                <Mail size={15} color={colors.gray[400]} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={form.email}
                  onChangeText={(v) => set('email', v)}
                  placeholder="you@company.com"
                  placeholderTextColor={colors.gray[400]}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            {/* Phone */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Phone number</Text>
              <View style={styles.inputWrap}>
                <Phone size={15} color={colors.gray[400]} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={form.phone}
                  onChangeText={(v) => set('phone', v)}
                  placeholder="+234 801 234 5678"
                  placeholderTextColor={colors.gray[400]}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password *</Text>
              <View style={styles.inputWrap}>
                <Lock size={15} color={colors.gray[400]} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={form.password}
                  onChangeText={(v) => set('password', v)}
                  placeholder="At least 8 characters"
                  placeholderTextColor={colors.gray[400]}
                  secureTextEntry={!showPassword}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={16} color={colors.gray[400]} />
                  ) : (
                    <Eye size={16} color={colors.gray[400]} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Short onboarding note */}
            <View style={styles.noteBox}>
              <CheckCircle2 size={14} color={colors.primary} />
              <Text style={styles.noteText}>
                Next step: add your business name, currency, and first store branch.
              </Text>
            </View>

            {/* Terms of Service & Privacy Policy acceptance */}
            <TouchableOpacity
              style={styles.termsRow}
              onPress={() => {
                setAcceptedTerms((v) => !v);
                if (error && !acceptedTerms) setError(null);
              }}
              activeOpacity={0.8}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: acceptedTerms }}
            >
              <View style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}>
                {acceptedTerms && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
              </View>
              <Text style={styles.termsText}>
                I agree to the{' '}
                <Text
                  style={styles.termsLink}
                  onPress={() => Linking.openURL(`${PUBLIC_WEB_URL}/terms`)}
                >
                  Terms of Service
                </Text>{' '}
                and{' '}
                <Text
                  style={styles.termsLink}
                  onPress={() => Linking.openURL(`${PUBLIC_WEB_URL}/privacy`)}
                >
                  Privacy Policy
                </Text>
                .
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.primaryBtn,
                (loading || !acceptedTerms) && styles.primaryBtnDisabled,
              ]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <UserPlus size={17} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Create Account</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.footerLink}>Sign in</Text>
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
    paddingHorizontal: 14,
    paddingBottom: 18,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: typography.weight.bold,
    color: '#FFFFFF',
  },
  heroSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },

  body: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.gray[100],
    ...shadows.md,
  },
  errorBanner: {
    backgroundColor: colors.errorSoft,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.error + '35',
  },
  errorText: {
    color: colors.errorDark || colors.error,
    fontSize: 12,
    fontWeight: typography.weight.medium,
  },
  row: { flexDirection: 'row', gap: 10, marginBottom: 11 },
  half: { flex: 1 },
  fieldGroup: { marginBottom: 11 },
  label: {
    fontSize: 12,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    marginBottom: 5,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 43,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 11,
    backgroundColor: colors.gray[50],
    paddingHorizontal: 10,
  },
  inputIcon: { marginRight: 8 },
  input: {
    flex: 1,
    fontSize: 13.5,
    color: colors.gray[900],
  },
  eyeBtn: { padding: 4 },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 2,
    marginBottom: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
  },
  noteText: {
    flex: 1,
    fontSize: 11.5,
    color: colors.primaryDark || colors.primary,
    lineHeight: 16,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.gray[300],
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  termsText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.gray[600],
  },
  termsLink: {
    color: colors.primary,
    fontWeight: typography.weight.bold,
    textDecorationLine: 'underline',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
    ...shadows.sm,
  },
  primaryBtnDisabled: { opacity: 0.65 },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: typography.weight.bold,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
  },
  footerText: { fontSize: 13.5, color: colors.gray[500] },
  footerLink: {
    fontSize: 13.5,
    color: colors.primary,
    fontWeight: typography.weight.bold,
  },
});
