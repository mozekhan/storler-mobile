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

/**
 * Standard screen wrapper.
 *
 * Props:
 *   header: React node (usually <ScreenHeader />)
 *   scroll: boolean, default true
 *   padded: boolean, default true
 *   edges: array of safe-area edges, default ['top']
 *   background: color override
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
  const content = (
    <View style={[styles.content, padded && styles.padded, contentContainerStyle]}>
      {children}
    </View>
  );

  const body = scroll ? (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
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
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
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