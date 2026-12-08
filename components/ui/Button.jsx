// components/ui/Button.jsx
import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import {
  colors,
  spacing,
  radius,
  typography,
  withAlpha,
} from '../../constants/tokens';

/**
 * Primary action button.
 *
 * Variants: primary | secondary | outline | ghost | danger
 * Sizes: sm | md | lg
 * States: default, loading, disabled
 */
export default function Button({
  children,
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon = null,
  iconPosition = 'left',
  fullWidth = false,
  onPress,
  style,
  textStyle,
}) {
  const isDisabled = disabled || loading;

  const variantStyles = VARIANTS[variant] || VARIANTS.primary;
  const sizeStyles = SIZES[size] || SIZES.md;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
      style={[
        styles.base,
        variantStyles.container,
        sizeStyles.container,
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variantStyles.text.color} size="small" />
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <View style={[styles.iconLeft, sizeStyles.iconGap]}>{icon}</View>
          )}
          <Text
            style={[
              styles.text,
              variantStyles.text,
              sizeStyles.text,
              textStyle,
            ]}
          >
            {children ?? title}
          </Text>
          {icon && iconPosition === 'right' && (
            <View style={[styles.iconRight, sizeStyles.iconGap]}>{icon}</View>
          )}
        </>
      )}
    </TouchableOpacity>
  );
}

const VARIANTS = {
  primary: {
    container: { backgroundColor: colors.primary },
    text: { color: colors.white },
  },
  secondary: {
    container: { backgroundColor: colors.gray[100], borderColor: colors.gray[300], borderWidth: 1,},
    text: { color: colors.gray[900] },
    
    
  },
  outline: {
    container: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: colors.primary,
    },
    text: { color: colors.primary },
  },
  ghost: {
    container: { backgroundColor: 'transparent' },
    text: { color: colors.primary },
  },
  danger: {
    container: { backgroundColor: colors.error },
    text: { color: colors.white },
  },
};

const SIZES = {
  sm: {
    container: { paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: radius.md },
    text: { fontSize: typography.size.sm },
    iconGap: { marginRight: spacing[1] },
  },
  md: {
    container: { paddingHorizontal: spacing[4], paddingVertical: spacing[3], borderRadius: radius.md },
    text: { fontSize: typography.size.md },
    iconGap: { marginRight: spacing[2] },
  },
  lg: {
    container: { paddingHorizontal: spacing[5], paddingVertical: spacing[4], borderRadius: radius.lg },
    text: { fontSize: typography.size.lg },
    iconGap: { marginRight: spacing[2] },
  },
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: typography.weight.semibold,
    letterSpacing: 0.2,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  iconLeft: {},
  iconRight: {},
});