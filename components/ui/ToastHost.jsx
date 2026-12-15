// components/ui/ToastHost.jsx
// Global toast renderer mounted in app/_layout.jsx, connected to stores/uiStore.js.

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react-native';
import useUIStore from '../../stores/uiStore';

const TONE_MAP = {
  success: { bg: '#064E3B', border: '#10B981', text: '#ECFDF5', Icon: CheckCircle2, iconColor: '#34D399' },
  error: { bg: '#450A0A', border: '#EF4444', text: '#FEF2F2', Icon: AlertCircle, iconColor: '#F87171' },
  warning: { bg: '#451A03', border: '#F59E0B', text: '#FFFBEB', Icon: AlertTriangle, iconColor: '#FBBF24' },
  info: { bg: '#0F172A', border: '#38BDF8', text: '#F0F9FF', Icon: Info, iconColor: '#38BDF8' },
};

export default function ToastHost() {
  const insets = useSafeAreaInsets();
  const toasts = useUIStore((s) => s.toasts || []);
  const hideToast = useUIStore((s) => s.hideToast);

  if (!toasts.length) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { top: Math.max(insets.top + 8, 16) }]}
    >
      {toasts.slice(-3).map((t) => {
        const tone = TONE_MAP[t.type] || TONE_MAP.info;
        const Icon = tone.Icon;
        return (
          <View
            key={t.id}
            style={[
              styles.toast,
              { backgroundColor: tone.bg, borderColor: tone.border },
            ]}
          >
            <Icon size={18} color={tone.iconColor} />
            <Text style={[styles.message, { color: tone.text }]} numberOfLines={3}>
              {t.message}
            </Text>
            <TouchableOpacity
              onPress={() => hideToast?.(t.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={16} color={tone.text} />
            </TouchableOpacity>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    gap: 8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  message: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
