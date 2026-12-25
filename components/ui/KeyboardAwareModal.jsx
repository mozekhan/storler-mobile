import React from 'react';
import {
  Modal,
  View,
  ScrollView,
  TouchableOpacity,
  Keyboard,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';

/**
 * Reusable keyboard-aware bottom-sheet / dialog modal for iOS & Android.
 *
 * Solves React Native <Modal> native-window keyboard overlap on BOTH iOS and Android
 * (including Android 15+ edge-to-edge) by dynamically lifting the modal sheet by the
 * exact active keyboard height and constraining maxHeight to the visible viewport above
 * the keyboard. Returns cleanly to its original position when the keyboard dismisses.
 */
export default function KeyboardAwareModal({
  visible,
  onClose,
  header = null,
  footer = null,
  scrollable = true,
  animationType = 'slide',
  presentation = 'sheet', // 'sheet' | 'center'
  sheetStyle,
  contentContainerStyle,
  children,
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { keyboardHeight, isKeyboardVisible } = useKeyboardHeight();

  // Compute safe max height so header + active input + pinned footer never clip behind keyboard
  const topAllowance = Math.max(insets.top, 24) + 20;
  const availableHeight = Math.max(240, windowHeight - keyboardHeight - topAllowance);
  const maxSheetHeight =
    presentation === 'center'
      ? Math.min(availableHeight, windowHeight * 0.85)
      : Math.min(availableHeight, windowHeight * 0.88);

  const bottomPadding = isKeyboardVisible
    ? Platform.OS === 'ios'
      ? 10
      : 8
    : Math.max(insets.bottom, 16);

  const handleBackdropPress = () => {
    if (isKeyboardVisible) {
      Keyboard.dismiss();
      return;
    }
    if (typeof onClose === 'function') onClose();
  };

  return (
    <Modal
      visible={Boolean(visible)}
      transparent
      animationType={animationType}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          presentation === 'center' ? styles.overlayCenter : styles.overlaySheet,
          { paddingBottom: keyboardHeight },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleBackdropPress}
        />
        <View
          style={[
            presentation === 'center' ? styles.centerCard : styles.sheetCard,
            { maxHeight: maxSheetHeight, paddingBottom: bottomPadding },
            sheetStyle,
          ]}
        >
          {header}
          {scrollable ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              showsVerticalScrollIndicator={false}
              automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
              bounces={false}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={[styles.nonScrollBody, contentContainerStyle]}>{children}</View>
          )}
          {footer}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  overlaySheet: {
    justifyContent: 'flex-end',
  },
  overlayCenter: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  sheetCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  centerCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
  },
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  nonScrollBody: {
    flexShrink: 1,
  },
});
