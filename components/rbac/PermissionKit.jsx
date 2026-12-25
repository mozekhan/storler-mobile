import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldAlert, Lock, X, ArrowLeft } from 'lucide-react-native';
import { useRole } from '../../hooks/useRole';
import { colors, radius } from '../../constants/tokens';

/**
 * 3-Tier Rule 1 (Completely Restricted):
 * Hides unauthorized cards, menu items, or sections completely.
 */
export function PermissionGuard({ anyOf, allOf, fallback = null, children }) {
  const { canAny, canAll } = useRole();
  const allowed = (anyOf ? canAny(anyOf) : true) && (allOf ? canAll(allOf) : true);
  if (!allowed) return fallback;
  return children;
}

/**
 * Friendly role-restriction modal (never displays raw 403 / RBAC jargon).
 * Properly padded and centered across small and large Android/iOS screens.
 */
export function PermissionDeniedModal({ visible, title, message, onClose }) {
  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.modalCard} onPress={() => {}}>
          <View style={styles.modalHeader}>
            <View style={styles.iconCircle}>
              <ShieldAlert size={22} color="#D97706" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.modalTitle} numberOfLines={2}>
                {title || 'Action Not Allowed'}
              </Text>
              <View style={styles.notAllowedPill}>
                <Lock size={10} color="#92400E" />
                <Text style={styles.notAllowedPillText}>NOT ALLOWED</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={18} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.messageBox}>
            <Text style={styles.modalMessage}>
              {message ||
                'Your current role does not have permission to perform this action. Contact your business administrator if you need access.'}
            </Text>
          </View>

          <TouchableOpacity style={styles.okBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.okBtnText}>Got it</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

/**
 * 3-Tier Rule 2 (Mixed-Access Action):
 * Preserves the button/action in mixed-access screens while marking restricted actions
 * clearly and opening a friendly explanation modal on tap.
 *
 * - `compact={true}`: for small icon-only header/row buttons (e.g. 36x36 `+`, `Edit`, `Archive`).
 *   Renders a crisp floating amber lock indicator at the top-right corner without overflowing.
 * - `compact={false}` (default): for full-width or labeled buttons.
 *   Renders a clean, non-wrapping inline `Not Allowed` pill badge with lock icon.
 */
export function PermissionAction({
  anyOf,
  allOf,
  restrictedTitle = 'Action Not Allowed',
  restrictedMessage = 'Your current role does not have permission to perform this action. Contact your business administrator if you need access.',
  onPress,
  style,
  children,
  showBadge = true,
  compact = false,
  disabled = false,
}) {
  const { canAny, canAll } = useRole();
  const [showDenied, setShowDenied] = useState(false);
  const allowed = (anyOf ? canAny(anyOf) : true) && (allOf ? canAll(allOf) : true);

  if (allowed) {
    return (
      <TouchableOpacity
        style={style}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.8}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <>
      <TouchableOpacity
        style={[
          style,
          styles.restrictedAction,
          compact ? styles.restrictedCompactWrap : styles.restrictedFullWrap,
        ]}
        onPress={() => setShowDenied(true)}
        activeOpacity={0.85}
      >
        {compact ? (
          <>
            {children}
            {showBadge && (
              <View style={styles.compactLockBadge} pointerEvents="none">
                <Lock size={9} color="#92400E" />
              </View>
            )}
          </>
        ) : (
          <View style={styles.restrictedInner}>
            <View style={styles.childrenRow}>{children}</View>
            {showBadge && (
              <View style={styles.badge}>
                <Lock size={10} color="#92400E" />
                <Text style={styles.badgeText} numberOfLines={1}>
                  Not Allowed
                </Text>
              </View>
            )}
          </View>
        )}
      </TouchableOpacity>
      <PermissionDeniedModal
        visible={showDenied}
        title={restrictedTitle}
        message={restrictedMessage}
        onClose={() => setShowDenied(false)}
      />
    </>
  );
}

/**
 * Route-level guard for screens that are completely inaccessible to a role.
 */
export function ScreenPermissionGuard({
  anyOf,
  allOf,
  title = 'Access Restricted',
  message = 'Your current role does not permit access to this screen. Contact your business administrator if you need access.',
  children,
}) {
  const router = useRouter();
  const { canAny, canAll } = useRole();
  const allowed = (anyOf ? canAny(anyOf) : true) && (allOf ? canAll(allOf) : true);

  if (allowed) return children;

  return (
    <View style={styles.guardContainer}>
      <View style={styles.guardCard}>
        <View style={styles.guardIconCircle}>
          <ShieldAlert size={28} color="#D97706" />
        </View>
        <View style={styles.notAllowedPill}>
          <Lock size={10} color="#92400E" />
          <Text style={styles.notAllowedPillText}>ACCESS RESTRICTED</Text>
        </View>
        <Text style={styles.guardTitle}>{title}</Text>
        <Text style={styles.guardMessage}>{message}</Text>
        <TouchableOpacity
          style={[styles.okBtn, { width: '100%' }]}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(app)/(tabs)'))}
          activeOpacity={0.85}
        >
          <ArrowLeft size={16} color="#FFFFFF" />
          <Text style={styles.okBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: radius?.xl || 20,
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.18,
        shadowRadius: 20,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 21,
  },
  notAllowedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 5,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  notAllowedPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.4,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  messageBox: {
    marginTop: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  modalMessage: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#334155',
  },
  okBtn: {
    marginTop: 18,
    backgroundColor: colors.primary || '#5145CD',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  okBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  restrictedAction: {
    opacity: 0.82,
  },
  restrictedCompactWrap: {
    position: 'relative',
    overflow: 'visible',
  },
  restrictedFullWrap: {
    overflow: 'hidden',
  },
  compactLockBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  restrictedInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexShrink: 1,
  },
  childrenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexShrink: 1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
  },
  guardContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  guardCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: radius?.xl || 20,
    paddingHorizontal: 24,
    paddingVertical: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  guardIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  guardTitle: {
    marginTop: 12,
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  guardMessage: {
    marginTop: 8,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#475569',
    textAlign: 'center',
  },
});
