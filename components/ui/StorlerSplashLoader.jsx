// components/ui/StorlerSplashLoader.jsx
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Animated,
  Easing,
  StyleSheet,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import StorlerLogo from './StorlerLogo';

/**
 * Branded animated initial loading screen using the official Storler logo
 * on Storler's signature dark background with emerald & purple ambient accents.
 */
export default function StorlerSplashLoader({ message = 'Preparing your workspace…' }) {
  const entranceOpacity = useRef(new Animated.Value(0)).current;
  const entranceScale = useRef(new Animated.Value(0.84)).current;
  const breatheScale = useRef(new Animated.Value(1)).current;
  const ringScale = useRef(new Animated.Value(0.95)).current;
  const ringOpacity = useRef(new Animated.Value(0.45)).current;
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    // Smooth entrance
    Animated.parallel([
      Animated.timing(entranceOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(entranceScale, {
        toValue: 1,
        friction: 6,
        tension: 70,
        useNativeDriver: true,
      }),
    ]).start();

    // Gentle logo breathing loop
    const breatheLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheScale, {
          toValue: 1.06,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breatheScale, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    // Expanding emerald pulse ring
    const ringLoop = Animated.loop(
      Animated.parallel([
        Animated.timing(ringScale, {
          toValue: 1.55,
          duration: 1800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 1800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    // Sequential loading dots
    const makeDotAnim = (val, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 320, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.25, duration: 320, useNativeDriver: true }),
          Animated.delay(640 - delay),
        ]),
      );

    const d1 = makeDotAnim(dot1, 0);
    const d2 = makeDotAnim(dot2, 200);
    const d3 = makeDotAnim(dot3, 400);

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
  }, [entranceOpacity, entranceScale, breatheScale, ringScale, ringOpacity, dot1, dot2, dot3]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Subtle brand ambient glows (emerald & purple) */}
      <View pointerEvents="none" style={styles.glowTopRight} />
      <View pointerEvents="none" style={styles.glowBottomLeft} />

      <Animated.View
        style={[
          styles.centerContent,
          {
            opacity: entranceOpacity,
            transform: [{ scale: entranceScale }],
          },
        ]}
      >
        <View style={styles.logoStage}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulseRing,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.logoFrame,
              { transform: [{ scale: breatheScale }] },
            ]}
          >
            <StorlerLogo variant="icon" size={92} theme="dark" />
          </Animated.View>
        </View>

        <Text style={styles.brandName}>Storler</Text>
        <Text style={styles.tagline}>AI BUSINESS OS</Text>

        <View style={styles.dotsRow}>
          <Animated.View style={[styles.dot, { opacity: dot1, backgroundColor: '#10B981' }]} />
          <Animated.View style={[styles.dot, { opacity: dot2, backgroundColor: '#14B8A6' }]} />
          <Animated.View style={[styles.dot, { opacity: dot3, backgroundColor: '#8B5CF6' }]} />
        </View>

        {message ? <Text style={styles.message}>{message}</Text> : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  glowTopRight: {
    position: 'absolute',
    top: -110,
    right: -90,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  glowBottomLeft: {
    position: 'absolute',
    bottom: -120,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(124, 58, 237, 0.16)',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  logoStage: {
    width: 132,
    height: 132,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  pulseRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  logoFrame: {
    padding: 8,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#10B981',
    shadowOpacity: 0.28,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  brandName: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  tagline: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.6,
    color: '#34D399',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 26,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  message: {
    marginTop: 12,
    fontSize: 12.5,
    color: 'rgba(203, 213, 225, 0.8)',
    fontWeight: '500',
  },
});
