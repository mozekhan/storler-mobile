// components/ui/Input.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { colors, spacing, radius, typography } from '../../constants/tokens';
import InfoLabel from './InfoLabel';

/**
 * Form input with label, error, prefix/suffix, secure-text toggle.
 */
const Input = React.forwardRef(function Input(
  {
    label,
    value,
    onChangeText,
    placeholder,
    error,
    helperText,
    prefixIcon,
    suffixIcon,
    secureTextEntry = false,
    multiline = false,
    numberOfLines = 1,
    keyboardType = 'default',
    autoCapitalize = 'sentences',
    autoComplete,
    editable = true,
    required = false,
    infoKey = null,
    info = null,
    style,
    inputStyle,
    onFocus,
    onBlur,
    ...rest
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [secure, setSecure] = useState(secureTextEntry);

  return (
    <View style={[styles.container, style]}>
      {label && (
        infoKey || info ? (
          <InfoLabel label={label} required={required} infoKey={infoKey} info={info} />
        ) : (
          <Text style={styles.label}>
            {label}
            {required && <Text style={styles.required}> *</Text>}
          </Text>
        )
      )}
      <View
        style={[
          styles.inputWrapper,
          focused && styles.inputWrapperFocused,
          error && styles.inputWrapperError,
          !editable && styles.inputWrapperDisabled,
        ]}
      >
        {prefixIcon && <View style={styles.prefix}>{prefixIcon}</View>}
        <TextInput
          ref={ref}
          style={[styles.input, multiline && styles.multiline, inputStyle]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.gray[400]}
          secureTextEntry={secure}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          editable={editable}
          onFocus={(e) => {
            setFocused(true);
            if (typeof onFocus === 'function') onFocus(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            if (typeof onBlur === 'function') onBlur(e);
          }}
          textAlignVertical={multiline ? 'top' : 'center'}
          {...rest}
        />
        {secureTextEntry && (
          <TouchableOpacity
            style={styles.suffix}
            onPress={() => setSecure(!secure)}
          >
            <Text style={styles.suffixText}>{secure ? 'Show' : 'Hide'}</Text>
          </TouchableOpacity>
        )}
        {!secureTextEntry && suffixIcon && (
          <View style={styles.suffix}>{suffixIcon}</View>
        )}
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helper}>{helperText}</Text>
      ) : null}
    </View>
  );
});

export default Input;

const styles = StyleSheet.create({
  container: { marginBottom: spacing[4] },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
    marginBottom: spacing[2],
  },
  required: { color: colors.error },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: 48,
  },
  inputWrapperFocused: {
    borderColor: colors.borderFocus,
    backgroundColor: colors.primarySoft,
  },
  inputWrapperError: {
    borderColor: colors.error,
  },
  inputWrapperDisabled: {
    backgroundColor: colors.gray[50],
  },
  input: {
    flex: 1,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontSize: typography.size.md,
    color: colors.gray[900],
  },
  multiline: {
    minHeight: 100,
    paddingTop: spacing[3],
  },
  prefix: { paddingLeft: spacing[4] },
  suffix: { paddingRight: spacing[4] },
  suffixText: {
    fontSize: typography.size.sm,
    color: colors.primary,
    fontWeight: typography.weight.medium,
  },
  error: {
    fontSize: typography.size.sm,
    color: colors.error,
    marginTop: spacing[1],
  },
  helper: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
    marginTop: spacing[1],
  },
});