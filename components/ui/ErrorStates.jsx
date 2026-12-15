// components/ui/ErrorStates.jsx
// Reusable user-friendly error, network, permission-denied, and inline field error components.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { WifiOff, ShieldAlert, AlertTriangle, RefreshCw } from 'lucide-react-native';

export function FriendlyErrorState({
  title = 'Something went wrong',
  message = 'We could not load this information right now. Please try again.',
  onRetry,
  retryLabel = 'Try Again',
  requestId,
  variant = 'error', // 'error' | 'network' | 'permission'
}) {
  const Icon =
    variant === 'network' ? WifiOff : variant === 'permission' ? ShieldAlert : AlertTriangle;
  const iconColor =
    variant === 'network' ? '#3B82F6' : variant === 'permission' ? '#F59E0B' : '#EF4444';
  const iconBg =
    variant === 'network'
      ? 'rgba(59, 130, 246, 0.12)'
      : variant === 'permission'
      ? 'rgba(245, 158, 11, 0.12)'
      : 'rgba(239, 68, 68, 0.12)';

  return (
    <View style={styles.box}>
      <View style={[styles.iconWrap, { backgroundColor: iconBg }]}>
        <Icon size={28} color={iconColor} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {requestId ? <Text style={styles.ref}>Reference: {requestId}</Text> : null}
      {onRetry ? (
        <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.8}>
          <RefreshCw size={15} color="#FFFFFF" />
          <Text style={styles.retryText}>{retryLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function NetworkErrorState({ onRetry, message }) {
  return (
    <FriendlyErrorState
      variant="network"
      title="Connection Issue"
      message={
        message ||
        'We couldn’t connect to Storler. Please check your internet connection and try again.'
      }
      onRetry={onRetry}
    />
  );
}

export function PermissionDeniedState({ message }) {
  return (
    <FriendlyErrorState
      variant="permission"
      title="Access Restricted"
      message={
        message ||
        "You don't have permission to access this section. Contact your business administrator if you need access."
      }
    />
  );
}

export function InlineFieldError({ message }) {
  if (!message) return null;
  return <Text style={styles.inlineError}>{message}</Text>;
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    margin: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  message: {
    marginTop: 6,
    fontSize: 13.5,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
  },
  ref: {
    marginTop: 8,
    fontSize: 11,
    color: '#94A3B8',
    fontFamily: 'monospace',
  },
  retryBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#10B981',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inlineError: {
    marginTop: 4,
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
});
