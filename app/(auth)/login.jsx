// app/(auth)/login.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LogIn, Mail, Lock, Sparkles } from 'lucide-react-native';
import { useAuth } from '../../hooks/useAuth';
import { colors, spacing, typography, radius, shadows } from '../../constants/tokens';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // const handleLogin = async () => {
  //   if (!email.trim() || !password) {
  //     setError('Enter your email and password');
  //     return;
  //   }
  //   setLoading(true);
  //   setError(null);
  //   try {
  //     const result = await login(email.trim().toLowerCase(), password);
  //     if (!result.success) {
  //       setError(result.error || 'Login failed');
  //     }
  //     // On success, the root layout will redirect based on auth state
  //   } finally {
  //     setLoading(false);
  //   }
  // };


const handleLogin = async () => {
  if (!email.trim() || !password) {
    setError('Enter your email and password');
    return;
  }

  setLoading(true);
  setError(null);

  try {
    const result = await login(
      email.trim().toLowerCase(),
      password
    );

    if (!result.success) {
      setError(result.error || 'Login failed');
      return;
    }

    // Authentication and token storage have completed.
    // Return to the index route for role-based navigation.
    router.replace('/');

  } catch (error) {
    console.error('Login navigation error:', error);
    setError('Unable to complete login. Please try again.');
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
          {/* Brand hero */}
          <View style={styles.hero}>
            <View style={styles.logo}>
              <Sparkles size={32} color={colors.white} />
            </View>
            <Text style={styles.title}>Store Management</Text>
            <Text style={styles.subtitle}>
              Sign in to manage your business
            </Text>
          </View>

          {/* Form card */}
          <View style={styles.card}>
            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              prefixIcon={<Mail size={18} color={colors.gray[400]} />}
            />

            <Input
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry
              prefixIcon={<Lock size={18} color={colors.gray[400]} />}
            />

            <TouchableOpacity
              style={styles.forgotLink}
              onPress={() => router.push('/(auth)/forgot-password')}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              onPress={handleLogin}
              icon={<LogIn size={18} color={colors.white} />}
            >
              Sign In
            </Button>
          </View>

          {/* Sign up prompt */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <TouchableOpacity
              onPress={() => router.push('/(auth)/register')}
            >
              <Text style={styles.footerLink}>Create one</Text>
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
    paddingVertical: spacing[8],
  },
  hero: {
    alignItems: 'center',
    marginTop: spacing[8],
    marginBottom: spacing[8],
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[5],
    ...shadows.lg,
  },
  title: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.size.md,
    color: colors.gray[500],
    textAlign: 'center',
    marginTop: spacing[2],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[6],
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
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: spacing[5],
    marginTop: -spacing[2],
  },
  forgotText: {
    color: colors.primary,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing[8],
  },
  footerText: {
    fontSize: typography.size.md,
    color: colors.gray[500],
  },
  footerLink: {
    fontSize: typography.size.md,
    color: colors.primary,
    fontWeight: typography.weight.semibold,
  },
});