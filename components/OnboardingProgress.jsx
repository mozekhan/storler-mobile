// components/OnboardingProgress.jsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography, radius } from '../constants/tokens';

export default function OnboardingProgress({ step, total }) {
  return (
    <View style={styles.container}>
      <View style={styles.track}>
        {Array.from({ length: total }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < step && styles.dotCompleted,
              i === step && styles.dotActive,
            ]}
          />
        ))}
      </View>
      <Text style={styles.label}>Step {step + 1} of {total}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', marginBottom: spacing[6] },
  track: {
    flexDirection: 'row',
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  dot: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gray[200],
  },
  dotActive: { backgroundColor: colors.primary },
  dotCompleted: { backgroundColor: colors.primary },
  label: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
  },
});