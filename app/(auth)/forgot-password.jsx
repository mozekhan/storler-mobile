import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Mail, CheckCircle2, Send } from 'lucide-react-native';
import AuthService from '../../services/authService';
import { colors, spacing, typography, radius, shadows } from '../../constants/tokens';
import Screen from '../../components/ui/Screen';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await AuthService.resetPassword(trimmed);
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send reset request');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <Screen scroll={false}>
        <View style={styles.submittedWrap}>
          <View style={styles.successBadge}>
            <CheckCircle2 size={44} color={colors.success} />
          </View>
          <Text style={styles.submittedTitle}>Check your email</Text>
          <Text style={styles.submittedText}>
            If an account exists for <Text style={styles.emailHighlight}>{email.trim().toLowerCase()}</Text>, a password reset link has been sent.
          </Text>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => router.replace('/(auth)/login')}
            style={{ marginTop: spacing[6] }}
          >
            Back to Sign In
          </Button>
        </View>
      </Screen>
    );
  }

  return (
    <Screen keyboardAvoiding>
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <ArrowLeft size={22} color={colors.gray[700]} />
        </TouchableOpacity>

        <View style={styles.hero}>
          <Text style={styles.title}>Reset your password</Text>
          <Text style={styles.subtitle}>
            Enter the email linked to your Storler account and we will send reset instructions.
          </Text>
        </View>

        <View style={styles.card}>
          {error && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Input
            label="Email Address"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (error) setError(null);
            }}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            prefixIcon={<Mail size={18} color={colors.gray[400]} />}
            required
          />

          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onPress={handleSubmit}
            icon={<Send size={18} color={colors.white} />}
          >
            Send Reset Link
          </Button>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing[4],
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    marginBottom: spacing[4],
  },
  hero: {
    marginBottom: spacing[6],
  },
  title: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  subtitle: {
    fontSize: typography.size.md,
    color: colors.gray[500],
    marginTop: spacing[2],
    lineHeight: 22,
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
  errorText: {
    color: colors.errorDark,
    fontSize: typography.size.sm,
  },
  submittedWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[6],
  },
  successBadge: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[5],
  },
  submittedTitle: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    textAlign: 'center',
  },
  submittedText: {
    fontSize: typography.size.md,
    color: colors.gray[500],
    textAlign: 'center',
    marginTop: spacing[2],
    lineHeight: 22,
  },
  emailHighlight: {
    color: colors.gray[900],
    fontWeight: typography.weight.semibold,
  },
});
