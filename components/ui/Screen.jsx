// components/ui/Screen.jsx
import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../../constants/tokens';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';

/**
 * Standard screen wrapper with reliable cross-platform keyboard avoidance.
 *
 * Props:
 *   header: React node (usually <ScreenHeader />)
 *   scroll: boolean, default true
 *   padded: boolean, default true
 *   edges: array of safe-area edges, default ['top']
 *   background: color override
 *   keyboardAvoiding: boolean, default false
 */
export default function Screen({
  header,
  children,
  scroll = true,
  padded = true,
  edges = ['top'],
  background = colors.background,
  contentContainerStyle,
  keyboardAvoiding = false,
}) {
  const { keyboardHeight } = useKeyboardHeight();

  // On Android (especially Android 15+ edge-to-edge), add safe bottom inset when keyboard opens
  // so bottom inputs inside scrollable forms stay comfortably above the IME.
  const androidExtraBottom =
    keyboardAvoiding && Platform.OS === 'android' && keyboardHeight > 0
      ? Math.min(keyboardHeight, 320)
      : 0;

  const content = (
    <View
      style={[
        styles.content,
        padded && styles.padded,
        contentContainerStyle,
        androidExtraBottom > 0 && !scroll ? { paddingBottom: androidExtraBottom } : null,
      ]}
    >
      {children}
    </View>
  );

  const body = scroll ? (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.scrollContent,
        androidExtraBottom > 0 ? { paddingBottom: androidExtraBottom } : null,
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      showsVerticalScrollIndicator={false}
    >
      {content}
    </ScrollView>
  ) : (
    content
  );

  const wrapped = keyboardAvoiding ? (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      // Header is rendered ABOVE this KAV, so offset is 0 (prevents excess gap on iOS)
      keyboardVerticalOffset={0}
    >
      {body}
    </KeyboardAvoidingView>
  ) : (
    body
  );

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: background }]} edges={edges}>
      {header}
      {wrapped}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  content: { flex: 1 },
  padded: { paddingHorizontal: 10, paddingVertical: spacing[3] },
});
