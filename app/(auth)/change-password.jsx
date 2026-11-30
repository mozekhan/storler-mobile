import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock, ShieldCheck } from 'lucide-react-native';
import AuthService from '../../services/authService';
import { validators } from '../../utils/validators';
import { colors, spacing, typography, radius, shadows } from '../../constants/tokens';
import Screen from '../../components/ui/Screen';
import ScreenHeader from '../../components/ui/ScreenHeader';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: null }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.currentPassword) {
      nextErrors.currentPassword = 'Current password is required';
    }
    if (!form.newPassword) {
      nextErrors.newPassword = 'New password is required';
    } else {
      const check = validators.password(form.newPassword);
      if (!check.valid) nextErrors.newPassword = check.message;
    }
    if (form.newPassword !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await AuthService.changePassword(form.currentPassword, form.newPassword);
      Alert.alert('Success', 'Your password has been updated.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert(
        'Error',
        err.response?.data?.message || err.message || 'Failed to change password',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen
      header={<ScreenHeader title="Change Password" showBack />}
      keyboardAvoiding
    >
      <View style={styles.card}>
        <Text style={styles.description}>
          Choose a strong password with at least 8 characters, including uppercase, lowercase, a number, and a symbol.
        </Text>

        <Input
          label="Current Password"
          value={form.currentPassword}
          onChangeText={(v) => setField('currentPassword', v)}
          placeholder="Enter current password"
          secureTextEntry
          error={errors.currentPassword}
          prefixIcon={<Lock size={18} color={colors.gray[400]} />}
          required
        />

        <Input
          label="New Password"
          value={form.newPassword}
          onChangeText={(v) => setField('newPassword', v)}
          placeholder="Enter new password"
          secureTextEntry
          error={errors.newPassword}
          prefixIcon={<Lock size={18} color={colors.gray[400]} />}
          required
        />

        <Input
          label="Confirm New Password"
          value={form.confirmPassword}
          onChangeText={(v) => setField('confirmPassword', v)}
          placeholder="Confirm new password"
          secureTextEntry
          error={errors.confirmPassword}
          prefixIcon={<ShieldCheck size={18} color={colors.gray[400]} />}
          required
        />

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={handleSubmit}
        >
          Update Password
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    ...shadows.sm,
  },
  description: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
    marginBottom: spacing[5],
    lineHeight: 20,
  },
});
