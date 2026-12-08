// components/ui/Card.jsx
import React, { useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { colors, spacing, radius, typography, shadows } from '../../constants/tokens';

export default function Card({
  children,
  onPress,
  padded = true,
  elevated = true,
  style,
}) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  if (!onPress) {
    return (
      <View
        style={[
          styles.card,
          padded && styles.padded,
          elevated && styles.elevated,
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.985,
      useNativeDriver: true,
      speed: 35,
      bounciness: 0,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 4,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View
        style={[
          styles.card,
          padded && styles.padded,
          elevated && styles.elevated,
          { transform: [{ scale: scaleAnim }] },
          style,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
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
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.gray[100],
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
