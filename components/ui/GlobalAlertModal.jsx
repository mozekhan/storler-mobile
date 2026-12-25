// components/ui/GlobalAlertModal.jsx
// Clean, modern Storler-themed alert & confirmation modal that replaces all native
// React Native Alert.alert() popups globally across the entire mobile app.

import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  X,
} from 'lucide-react-native';
import useAlertModalStore from '../../stores/alertModalStore';
import useUpgradePromptStore from '../../stores/upgradePromptStore';
import { colors, radius } from '../../constants/tokens';

const TONE_MAP = {
  info: {
    Icon: Info,
    iconColor: '#5B4FE9',
    iconBg: '#EEF2FF',
    accentBorder: 'rgba(91, 79, 233, 0.22)',
  },
  success: {
    Icon: CheckCircle2,
    iconColor: '#059669',
    iconBg: '#ECFDF5',
    accentBorder: 'rgba(16, 185, 129, 0.28)',
  },
  warning: {
    Icon: AlertTriangle,
    iconColor: '#D97706',
    iconBg: '#FFFBEB',
    accentBorder: 'rgba(245, 158, 11, 0.28)',
  },
  error: {
    Icon: XCircle,
    iconColor: '#DC2626',
    iconBg: '#FEF2F2',
    accentBorder: 'rgba(239, 68, 68, 0.26)',
  },
};

let installed = false;

/**
 * Installs the global Alert.alert override once at app bootstrap (app/_layout.jsx)
 * so every Alert.alert(title, message, buttons, options) across all 76+ screens
 * renders this modern Storler modal instead of the native OS popup.
 */
export function installGlobalAlertOverride() {
  if (installed) return;
  installed = true;
  Alert.alert = (title, message, buttons, options) => {
    // Never stack a generic error alert on top of the subscription UpgradeModal
    if (useUpgradePromptStore.getState().visible) return;
    useAlertModalStore.getState().showAlert(title, message, buttons, options);
  };
}

export default function GlobalAlertModal() {
  const { visible, title, message, tone, buttons, cancelable, dismissAlert } =
    useAlertModalStore();
  const upgradeVisible = useUpgradePromptStore((s) => s.visible);

  if (!visible || upgradeVisible) return null;

  const cfg = TONE_MAP[tone] || TONE_MAP.info;
  const IconComp = cfg.Icon;
  const safeButtons = Array.isArray(buttons) && buttons.length > 0 ? buttons : [{ text: 'OK' }];
  const stacked = safeButtons.length > 2;

  const handlePress = (btn) => {
    Haptics.selectionAsync().catch(() => {});
    dismissAlert();
    if (typeof btn?.onPress === 'function') {
      // Run callback after modal dismissal tick so nested modals/navigation transition smoothly
      setTimeout(() => {
        try {
          btn.onPress();
        } catch (err) {
          if (__DEV__) console.warn('[GlobalAlertModal] action error:', err);
        }
      }, 20);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (cancelable) dismissAlert();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (cancelable) dismissAlert();
        }}
      >
        <Pressable
          style={[styles.card, { borderColor: cfg.accentBorder }]}
          onPress={(e) => e.stopPropagation()}
        >
          {cancelable && (
            <TouchableOpacity
              onPress={dismissAlert}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Close dialog"
            >
              <X size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}

          <View style={[styles.iconWrap, { backgroundColor: cfg.iconBg }]}>
            <IconComp size={26} color={cfg.iconColor} />
          </View>

          <Text style={styles.title}>{title}</Text>
          {!!message && <Text style={styles.message}>{message}</Text>}

          <View style={[styles.actions, stacked && styles.actionsStacked]}>
            {safeButtons.map((btn, idx) => {
              const isCancel = btn?.style === 'cancel';
              const isDestructive = btn?.style === 'destructive';
              const btnStyle = isDestructive
                ? styles.btnDanger
                : isCancel
                ? styles.btnCancel
                : styles.btnPrimary;
              const txtStyle = isDestructive
                ? styles.btnDangerText
                : isCancel
                ? styles.btnCancelText
                : styles.btnPrimaryText;

              return (
                <TouchableOpacity
                  key={`${btn?.text || 'btn'}-${idx}`}
                  style={[styles.btnBase, btnStyle, !stacked && { flex: 1 }]}
                  onPress={() => handlePress(btn)}
                  activeOpacity={0.82}
                >
                  <Text style={[styles.btnTextBase, txtStyle]} numberOfLines={1}>
                    {btn?.text || 'OK'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: radius?.xl ?? 22,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOpacity: 0.22,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 4,
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  message: {
    marginTop: 8,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#475569',
    textAlign: 'center',
  },
  actions: {
    marginTop: 20,
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  actionsStacked: {
    flexDirection: 'column',
  },
  btnBase: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnPrimary: {
    backgroundColor: '#5B4FE9',
  },
  btnDanger: {
    backgroundColor: '#DC2626',
  },
  btnCancel: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  btnTextBase: {
    fontSize: 14,
    fontWeight: '700',
  },
  btnPrimaryText: { color: '#FFFFFF' },
  btnDangerText: { color: '#FFFFFF' },
  btnCancelText: { color: '#334155' },
});
