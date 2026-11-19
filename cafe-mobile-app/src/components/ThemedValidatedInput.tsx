import React, { useState, useRef, useImperativeHandle } from 'react';
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
  Pressable,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS, FONT_SIZES, RADIUS, SPACING } from '../theme/cafeTheme';
import { useCafeLanguage } from '../utils/useCafeLanguage';

export interface ThemedValidatedInputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  isValid?: boolean;
  showSuccess?: boolean;
  showSuccessIfPrefilled?: boolean;
  helperText?: string;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  leftIcon?: keyof typeof Feather.glyphMap;
  rightAction?: React.ReactNode;
  required?: boolean;
  forceValidate?: boolean;
  touched?: boolean;
}

/**
 * Premium Cafe-Themed Validated Input Component
 *
 * Provides isolated, real-time visual feedback:
 * - Real-time error messages and red highlights ONLY when the user actively interacts with this field (dirty/blurred).
 * - Untouched sibling inputs remain clean and pristine, preventing form-wide error cascading.
 * - Real-time success checkmarks appear as the user enters valid text.
 * - Entire input container is pressable to immediately focus the text input.
 */
export const ThemedValidatedInput = React.forwardRef<any, ThemedValidatedInputProps>(
  (
    {
      label,
      error,
      isValid,
      showSuccess = true,
      showSuccessIfPrefilled = false,
      helperText,
      containerStyle,
      inputStyle,
      leftIcon,
      rightAction,
      required = false,
      forceValidate = false,
      touched: externalTouched,
      value,
      onChangeText,
      onFocus,
      onBlur,
      multiline,
      ...props
    },
    ref
  ) => {
    const { tr } = useCafeLanguage();
    const inputRef = useRef<any>(null);
    useImperativeHandle(ref, () => inputRef.current);

    const [isFocused, setIsFocused] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [internalTouched, setInternalTouched] = useState(false);

    const isTouched = externalTouched !== undefined ? externalTouched : internalTouched;
    const hasValue = value !== undefined && value !== null && String(value).trim().length > 0;

    // A field only displays validation errors if it has been touched, typed into (dirty),
    // or if form submission has forced validation.
    const isInteracted = isDirty || isTouched || forceValidate;
    const hasError = isInteracted && Boolean(error);

    // Show success checkmark when valid and user interacted (or prefilled if explicitly enabled)
    const showValidCheck =
      showSuccess &&
      !hasError &&
      hasValue &&
      isValid === true &&
      (isInteracted || showSuccessIfPrefilled);

    const handleWrapperPress = () => {
      inputRef.current?.focus();
    };

    const handleChangeText = (text: string) => {
      if (!isDirty) {
        setIsDirty(true);
      }
      if (onChangeText) {
        onChangeText(text);
      }
    };

    const handleFocus = (e: any) => {
      setIsFocused(true);
      if (onFocus) onFocus(e);
    };

    const handleBlur = (e: any) => {
      setIsFocused(false);
      setInternalTouched(true);
      if (onBlur) onBlur(e);
    };

    return (
      <View style={[styles.container, containerStyle]}>
        {label ? (
          <View style={styles.labelRow}>
            <Text style={styles.label}>{tr(label)}</Text>
            {required && <Text style={styles.requiredStar}> *</Text>}
          </View>
        ) : null}

        <Pressable
          onPress={handleWrapperPress}
          style={[
            styles.inputWrapper,
            multiline && styles.inputWrapperMultiline,
            isFocused && styles.inputFocused,
            hasError && styles.inputError,
            showValidCheck && styles.inputSuccess,
          ]}
        >
          {leftIcon ? (
            <View style={[styles.leftIconBox, multiline && { marginTop: 10 }]}>
              <Feather
                name={leftIcon}
                size={16}
                color={
                  hasError
                    ? '#EF4444'
                    : isFocused
                    ? COLORS.primary
                    : COLORS.textPlaceholder
                }
              />
            </View>
          ) : null}

          <TextInput
            ref={inputRef}
            style={[
              styles.input,
              leftIcon ? { paddingLeft: 6 } : null,
              multiline && styles.inputMultiline,
              inputStyle,
            ]}
            placeholderTextColor={COLORS.textPlaceholder}
            placeholder={props.placeholder ? tr(props.placeholder) : undefined}
            value={value}
            onChangeText={handleChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            multiline={multiline}
            {...props}
          />

          {/* Right Status Icon or Custom Action */}
          <View style={styles.rightCluster}>
            {rightAction}

            {hasError ? (
              <Feather name="alert-circle" size={16} color="#EF4444" style={styles.statusIcon} />
            ) : showValidCheck ? (
              <Feather name="check-circle" size={16} color="#10B981" style={styles.statusIcon} />
            ) : null}
          </View>
        </Pressable>

        {/* Real-Time Feedback Helper / Error Message */}
        {hasError ? (
          <View style={styles.feedbackRow}>
            <Feather name="alert-circle" size={12} color="#DC2626" style={{ marginRight: 4, marginTop: 1 }} />
            <Text style={styles.errorText}>{tr(error)}</Text>
          </View>
        ) : helperText ? (
          <Text style={styles.helperText}>{tr(helperText)}</Text>
        ) : null}
      </View>
    );
  }
);

ThemedValidatedInput.displayName = 'ThemedValidatedInput';

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 0.2,
  },
  requiredStar: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    minHeight: 46,
    paddingHorizontal: SPACING.sm + 2,
  },
  inputWrapperMultiline: {
    alignItems: 'flex-start',
    minHeight: 70,
    paddingVertical: 6,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFFFFF',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  inputSuccess: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  leftIconBox: {
    marginRight: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: FONT_SIZES.sm + 0.5,
    color: COLORS.textPrimary,
    paddingVertical: 10,
  },
  inputMultiline: {
    textAlignVertical: 'top',
    paddingVertical: 6,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 6,
  },
  statusIcon: {
    marginLeft: 4,
  },
  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 2,
  },
  errorText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#DC2626',
    flex: 1,
  },
  helperText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
    paddingHorizontal: 2,
  },
});

export default ThemedValidatedInput;
