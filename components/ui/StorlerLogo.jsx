import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

const ICON_SOURCE = require('../../assets/storler-brand-assets/png/storler-icon-256.png');
const SYMBOL_SOURCE = require('../../assets/storler-brand-assets/png/storler-symbol-256.png');

/**
 * Reusable official Storler Logo component for Expo React Native.
 * Uses the approved official artwork directly from assets/storler-brand-assets.
 */
export default function StorlerLogo({
  variant = 'icon',
  size = 40,
  showWordmark = false,
  subtitle = null,
  theme = 'dark',
  style,
}) {
  const source = variant === 'symbol' ? SYMBOL_SOURCE : ICON_SOURCE;
  const isDark = theme === 'dark';

  return (
    <View
      style={[styles.row, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Storler logo"
    >
      <Image
        source={source}
        resizeMode="contain"
        style={[
          { width: size, height: size },
          variant === 'icon' && { borderRadius: Math.round(size * 0.22) },
        ]}
      />
      {showWordmark && (
        <View style={styles.textWrap}>
          <Text
            style={[
              styles.wordmark,
              { fontSize: size >= 44 ? 22 : 18, color: isDark ? '#FFFFFF' : '#0F172A' },
            ]}
          >
            Storler
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                { color: isDark ? 'rgba(255,255,255,0.78)' : '#64748B' },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textWrap: {
    justifyContent: 'center',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 1,
  },
});
