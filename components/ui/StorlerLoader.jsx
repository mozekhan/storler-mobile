// components/ui/StorlerLoader.jsx
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Animated,
  Easing,
  StyleSheet,
} from 'react-native';
import StorlerLogo from './StorlerLogo';

/**
 * Branded animated internal loading state matching StorlerSplashLoader,
 * tailored for in-app screens, tabs, lists, and modals.
 */
export default function StorlerLoader({
  message = 'Loading…',
  compact = false,
  fullScreen = true,
  dark = false,
  style,
}) {
  const entranceOpacity = useRef(new Animated.Value(0)).current;
  const breatheScale = useRef(new Animated.Value(1)).current;
  const ringScale = useRef(new Animated.Value(0.92)).current;
  const ringOpacity = useRef(new Animated.Value(0.45)).current;
  const dot1 = useRef(new Animated.Value(0.25)).current;
  const dot2 = useRef(new Animated.Value(0.25)).current;
  const dot3 = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    Animated.timing(entranceOpacity, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const breatheLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheScale, {
          toValue: 1.07,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breatheScale, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const ringLoop = Animated.loop(
      Animated.parallel([
        Animated.timing(ringScale, {
          toValue: 1.48,
          duration: 1500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 1500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    const makeDot = (val, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.25, duration: 280, useNativeDriver: true }),
          Animated.delay(560 - delay),
        ]),
      );

    const d1 = makeDot(dot1, 0);
    const d2 = makeDot(dot2, 180);
    const d3 = makeDot(dot3, 360);

    breatheLoop.start();
    ringLoop.start();
    d1.start();
    d2.start();
    d3.start();

    return () => {
      breatheLoop.stop();
      ringLoop.stop();
      d1.stop();
      d2.stop();
      d3.stop();
    };
  }, [entranceOpacity, breatheScale, ringScale, ringOpacity, dot1, dot2, dot3]);

  const logoSize = compact ? 42 : 58;
  const stageSize = compact ? 70 : 94;
  const ringSize = compact ? 56 : 76;

  return (
    <Animated.View
      style={[
        styles.container,
        fullScreen && styles.fullScreen,
        compact && styles.compactPad,
        dark && styles.darkBg,
        { opacity: entranceOpacity },
        style,
      ]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={message || 'Loading'}
    >
      <View style={[styles.stage, { width: stageSize, height: stageSize }]}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulseRing,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: Math.round(ringSize * 0.3),
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.logoBadge,
            dark && styles.logoBadgeDark,
            {
              borderRadius: Math.round(logoSize * 0.3),
              transform: [{ scale: breatheScale }],
            },
          ]}
        >
          <StorlerLogo variant="icon" size={logoSize} theme={dark ? 'dark' : 'light'} />
        </Animated.View>
      </View>

      <View style={styles.dotsRow}>
        <Animated.View style={[styles.dot, { opacity: dot1, backgroundColor: '#10B981' }]} />
        <Animated.View style={[styles.dot, { opacity: dot2, backgroundColor: '#14B8A6' }]} />
        <Animated.View style={[styles.dot, { opacity: dot3, backgroundColor: '#8B5CF6' }]} />
      </View>

      {message ? (
        <Text style={[styles.message, dark && styles.messageDark]}>{message}</Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  fullScreen: {
    flex: 1,
    minHeight: 220,
  },
  compactPad: {
    paddingVertical: 18,
  },
  darkBg: {
    backgroundColor: '#0F172A',
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  logoBadge: {
    padding: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.22)',
    shadowColor: '#0F172A',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  logoBadgeDark: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#10B981',
    shadowOpacity: 0.25,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  message: {
    marginTop: 8,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.2,
  },
  messageDark: {
    color: 'rgba(203, 213, 225, 0.85)',
  },
});
