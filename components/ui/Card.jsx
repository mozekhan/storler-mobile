// components/ui/Card.jsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing, radius, typography, shadows } from '../../constants/tokens';

export default function Card({
  children,
  onPress,
  padded = true,
  elevated = true,
  style,
}) {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container
      style={[
        styles.card,
        padded && styles.padded,
        elevated && styles.elevated,
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {children}
    </Container>
  );
}

Card.Title = function CardTitle({ children, style }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
};

Card.Subtitle = function CardSubtitle({ children, style }) {
  return <Text style={[styles.subtitle, style]}>{children}</Text>;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  padded: { padding: spacing[4] },
  elevated: shadows.sm,
  title: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[1],
  },
  subtitle: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
  },
});