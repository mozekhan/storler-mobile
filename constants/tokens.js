// constants/tokens.js
//
// Design system tokens — the ONLY place where raw color/spacing/radius
// values should live. Every component imports from here.
//
// Phase 4.5: replaces the older theme.js approach of scattered hex strings.
// Existing screens still work (theme.js re-exports these), but new code
// should import from here.

// ─────────────────────────────────────────────────────────
// COLORS
// ─────────────────────────────────────────────────────────
// Brand palette
const brand = {
  50:  '#F5F3FF',
  100: '#EDE9FE',
  200: '#DDD6FE',
  300: '#C4B5FD',
  400: '#A78BFA',
  500: '#8B5CF6',   // ← primary
  600: '#7C3AED',
  700: '#6D28D9',
  800: '#5B21B6',
  900: '#4C1D95',
};

// Semantic colors
const colors = {
  // Brand
  primary:        brand[500],
  primaryDark:    brand[700],
  primaryLight:   brand[300],
  primarySoft:    brand[50],

  // Status
  success:        '#10B981',
  successDark:    '#059669',
  successSoft:    '#ECFDF5',
  warning:        '#F59E0B',
  warningDark:    '#D97706',
  warningSoft:    '#FFFBEB',
  error:          '#EF4444',
  errorDark:      '#DC2626',
  errorSoft:      '#FEF2F2',
  info:           '#3B82F6',
  infoDark:       '#2563EB',
  infoSoft:       '#EFF6FF',

  // Neutrals (10 steps)
  gray: {
    50:  '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
  },

  // Base
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',

  // Backgrounds
  background: '#F9FAFB',
  surface:    '#FFFFFF',
  overlay:    'rgba(17, 24, 39, 0.5)',

  // Borders
  border:      '#E5E7EB',
  borderFocus: brand[500],
};

// ─────────────────────────────────────────────────────────
// SPACING — 4px base unit
// ─────────────────────────────────────────────────────────
const spacing = {
  0:  0,
  1:  4,
  2:  8,
  3:  12,
  4:  16,
  5:  20,
  6:  24,
  8:  32,
  10: 40,
  12: 48,
  16: 64,
};

// ─────────────────────────────────────────────────────────
// RADII
// ─────────────────────────────────────────────────────────
const radius = {
  none: 0,
  sm:   6,
  md:   10,
  lg:   14,
  xl:   20,
  full: 9999,
};

// ─────────────────────────────────────────────────────────
// TYPOGRAPHY — sizes as numbers (RN-friendly), weights as strings
// ─────────────────────────────────────────────────────────
const typography = {
  size: {
    xs:   11,
    sm:   13,
    base: 15,
    md:   16,
    lg:   18,
    xl:   20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
  },
  weight: {
    regular:  '400',
    medium:   '500',
    semibold: '600',
    bold:     '700',
  },
  lineHeight: {
    tight:   1.2,
    normal:  1.4,
    relaxed: 1.6,
  },
};

// ─────────────────────────────────────────────────────────
// SHADOWS — cross-platform
// ─────────────────────────────────────────────────────────
const shadows = {
  none: {},
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
};

// ─────────────────────────────────────────────────────────
// MOTION
// ─────────────────────────────────────────────────────────
const motion = {
  duration: {
    fast:   150,
    normal: 250,
    slow:   400,
  },
  easing: {
    // Use with Animated.timing's `easing` option
    standard: 'ease-in-out',
  },
};

// ─────────────────────────────────────────────────────────
// HELPER — apply alpha to a hex color
// ─────────────────────────────────────────────────────────
const withAlpha = (hex, alpha) => {
  if (!hex || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) {
    return hex;
  }
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0');
  return `${hex}${a}`;
};

module.exports = {
  brand,
  colors,
  spacing,
  radius,
  typography,
  shadows,
  motion,
  withAlpha,
};