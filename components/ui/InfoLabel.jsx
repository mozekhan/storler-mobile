// components/ui/InfoLabel.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, typography } from '../../constants/tokens';
import { FIELD_HELP } from '../../constants/fieldHelp';

/**
 * Reusable accessible field label with a tappable contextual information icon.
 * Tapping opens a compact, keyboard-safe modal card explaining what the field
 * does, how it affects the platform, and a clear example.
 */
export default function InfoLabel({
  label,
  required = false,
  infoKey = null,
  info = null,
  style,
  labelStyle,
}) {
  const [open, setOpen] = useState(false);

  const resolved = info
    ? typeof info === 'string'
      ? { title: label || 'Field Info', description: info }
      : info
    : infoKey && FIELD_HELP[infoKey]
    ? FIELD_HELP[infoKey]
    : null;

  return (
    <>
      <View style={[styles.row, style]}>
        <Text style={[styles.label, labelStyle]}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
        {resolved ? (
          <TouchableOpacity
            onPress={() => setOpen(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={`Information about ${label || resolved.title}`}
            style={styles.iconBtn}
          >
            <Ionicons name="information-circle-outline" size={16} color={colors.primary || '#10B981'} />
          </TouchableOpacity>
        ) : null}
      </View>

      {resolved ? (
        <Modal
          visible={open}
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleRow}>
                  <Ionicons name="information-circle" size={20} color={colors.primary || '#10B981'} />
                  <Text style={styles.cardTitle}>{resolved.title || label}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setOpen(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Close help"
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color={colors.gray?.[500] || '#64748B'} />
                </TouchableOpacity>
              </View>
              <Text style={styles.cardDesc}>{resolved.description}</Text>
              {resolved.example ? (
                <View style={styles.exampleBox}>
                  <Text style={styles.exampleText}>{resolved.example}</Text>
                </View>
              ) : null}
              <TouchableOpacity style={styles.gotItBtn} onPress={() => setOpen(false)}>
                <Text style={styles.gotItText}>Got it</Text>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing?.[2] ?? 6,
  },
  label: {
    fontSize: typography?.size?.sm ?? 13,
    fontWeight: typography?.weight?.medium ?? '600',
    color: colors?.gray?.[700] ?? '#334155',
  },
  required: {
    color: colors?.error ?? '#EF4444',
  },
  iconBtn: {
    padding: 2,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: radius?.lg ?? 16,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  cardDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#334155',
  },
  exampleBox: {
    marginTop: 10,
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors?.primary || '#10B981',
  },
  exampleText: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '500',
  },
  gotItBtn: {
    marginTop: 14,
    alignSelf: 'flex-end',
    backgroundColor: colors?.primary || '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  gotItText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
