import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react-native';
import { colors, spacing, radius, typography, shadows } from '../../constants/tokens';
import Button from './Button';

const TONE_MAP = {
  info: { icon: Info, color: colors.info, bg: colors.infoSoft },
  success: { icon: CheckCircle2, color: colors.success, bg: colors.successSoft },
  warning: { icon: AlertTriangle, color: colors.warning, bg: colors.warningSoft },
  error: { icon: XCircle, color: colors.error, bg: colors.errorSoft },
};

/**
 * Reusable modal dialog replacing scattered inline CustomAlertModal definitions.
 * Supports `buttons: [{ text, style: 'cancel' | 'destructive' | 'default', onPress }]`.
 */
export default function ConfirmModal({
  visible,
  title,
  message,
  tone = 'info',
  buttons = [{ text: 'OK' }],
  onClose,
}) {
  const cfg = TONE_MAP[tone] || TONE_MAP.info;
  const IconComp = cfg.icon;

  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={[styles.iconBadge, { backgroundColor: cfg.bg }]}>
              <IconComp size={20} color={cfg.color} />
            </View>
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
            {onClose && (
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.closeBtn}
              >
                <X size={18} color={colors.gray[400]} />
              </TouchableOpacity>
            )}
          </View>

          {!!message && <Text style={styles.message}>{message}</Text>}

          <View style={styles.footer}>
            {buttons.map((btn, idx) => {
              const variant =
                btn.style === 'cancel'
                  ? 'secondary'
                  : btn.style === 'destructive'
                    ? 'danger'
                    : 'primary';
              return (
                <Button
                  key={idx}
                  variant={variant}
                  size="sm"
                  style={styles.actionBtn}
                  onPress={() => {
                    if (btn.onPress) btn.onPress();
                    if (onClose) onClose();
                  }}
                >
                  {btn.text}
                </Button>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[5],
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  title: {
    flex: 1,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  closeBtn: {
    padding: spacing[1],
  },
  message: {
    fontSize: typography.size.base,
    color: colors.gray[600],
    lineHeight: 22,
    marginBottom: spacing[5],
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing[2],
    flexWrap: 'wrap',
  },
  actionBtn: {
    minWidth: 88,
  },
});
