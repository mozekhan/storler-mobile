// app/(auth)/register.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { UserPlus, ArrowLeft } from 'lucide-react-native';
import { colors, spacing, typography, radius, shadows } from '../../constants/tokens';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import api from '../../services/api';
import useAuthStore from '../../stores/authStore';

export default function RegisterScreen() {
  const router = useRouter();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleRegister = async () => {
    if (!form.firstName || !form.lastName || !form.email || !form.password) {
      setError('All fields are required');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters');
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
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={22} color={colors.gray[700]} />
          </TouchableOpacity>

          <View style={styles.hero}>
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Set up your business in a few minutes
            </Text>
          </View>

          <View style={styles.card}>
            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <View style={styles.row}>
              <View style={styles.half}>
                <Input
                  label="First Name"
                  value={form.firstName}
                  onChangeText={(v) => set('firstName', v)}
                  placeholder="Jane"
                  autoCapitalize="words"
                />
              </View>
              <View style={styles.half}>
                <Input
                  label="Last Name"
                  value={form.lastName}
                  onChangeText={(v) => set('lastName', v)}
                  placeholder="Doe"
                  autoCapitalize="words"
                />
              </View>
            </View>

            <Input
              label="Email"
              value={form.email}
              onChangeText={(v) => set('email', v)}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Input
              label="Phone"
              value={form.phone}
              onChangeText={(v) => set('phone', v)}
              placeholder="+234 801 234 5678"
              keyboardType="phone-pad"
            />

            <Input
              label="Password"
              value={form.password}
              onChangeText={(v) => set('password', v)}
              placeholder="At least 8 characters"
              secureTextEntry
              helperText="Use a mix of letters, numbers, and symbols"
            />

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              onPress={handleRegister}
              icon={<UserPlus size={18} color={colors.white} />}
            >
              Create Account
            </Button>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.footerLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[4],
  },
  backButton: {
    width: 40, height: 40,
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  hero: { marginBottom: spacing[6] },
  title: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  subtitle: {
    fontSize: typography.size.md,
    color: colors.gray[500],
    marginTop: spacing[2],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    ...shadows.md,
  },
  errorBanner: {
    backgroundColor: colors.errorSoft,
    borderRadius: radius.md,
    padding: spacing[3],
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.error + '40',
  },
  errorText: { color: colors.errorDark, fontSize: typography.size.sm },
  row: { flexDirection: 'row', gap: spacing[3] },
  half: { flex: 1 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing[6],
  },
  footerText: { fontSize: typography.size.md, color: colors.gray[500] },
  footerLink: {
    fontSize: typography.size.md,
    color: colors.primary,
    fontWeight: typography.weight.semibold,
  },
});