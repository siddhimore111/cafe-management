/**
 * Authentication validation and normalization utilities.
 */

export interface NormalizedIdentifier {
  value: string;
  type: 'email' | 'mobile' | 'username';
}

/**
 * Normalizes an identifier (email to lowercase, mobile to 10 digits, or username trimmed).
 */
export const normalizeIdentifier = (identifier: string): NormalizedIdentifier => {
  const trimmed = (identifier || '').trim();

  // Email mode
  if (trimmed.includes('@')) {
    return {
      value: trimmed.toLowerCase(),
      type: 'email',
    };
  }

  // Mobile mode: Strip formatting and optional +91/91 prefix
  const compactDigits = trimmed.replace(/[\s-]/g, '');
  const mobileDigits = compactDigits.startsWith('+91')
    ? compactDigits.slice(3)
    : compactDigits.startsWith('91') && compactDigits.length === 12
    ? compactDigits.slice(2)
    : compactDigits;

  if (/^[6-9]\d{9}$/.test(mobileDigits)) {
    return {
      value: mobileDigits,
      type: 'mobile',
    };
  }

  // Fallback username mode
  return {
    value: trimmed,
    type: 'username',
  };
};

/**
 * Formats or cleans mobile digits while typing in the input field.
 */
export const normalizeMobileForDisplay = (digits: string): string => {
  if (!digits) return '';
  return digits.replace(/\D/g, '').slice(0, 10);
};

/**
 * Validates a login identifier (username, email, or mobile).
 * Returns an empty string if valid, or a descriptive error message if invalid.
 */
export const validateIdentifier = (value: string): string => {
  if (!value || !value.trim()) {
    return 'Username, email address, or mobile number is required';
  }

  const trimmed = value.trim();

  // Email format validation
  if (trimmed.includes('@')) {
    const emailRegex = /^[A-Za-z0-9]+([._%+-][A-Za-z0-9]+)*@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
    if (!emailRegex.test(trimmed)) {
      return 'Please enter a valid email address';
    }
    return '';
  }

  // Mobile format validation
  const digitsOnly = trimmed.replace(/[\s-]/g, '');
  const isNumeric = /^[+0-9]+$/.test(digitsOnly);

  if (isNumeric) {
    const mobileDigits = digitsOnly.startsWith('+91')
      ? digitsOnly.slice(3)
      : digitsOnly.startsWith('91') && digitsOnly.length === 12
      ? digitsOnly.slice(2)
      : digitsOnly;

    if (mobileDigits.length !== 10) {
      return 'Mobile number must contain exactly 10 digits';
    }
    if (!/^[6-9]/.test(mobileDigits)) {
      return 'Mobile number must start with 6, 7, 8, or 9';
    }
    return '';
  }

  // Username / Name validation
  if (trimmed.length < 2) {
    return 'Username must be at least 2 characters';
  }

  if (trimmed.length > 50) {
    return 'Username cannot exceed 50 characters';
  }

  return '';
};

/**
 * Validates if the given string is a strictly valid registered email address.
 */
export const isValidEmail = (email: string): boolean => {
  if (!email || !email.trim()) return false;
  const regex = /^[A-Za-z0-9]+([._%+-][A-Za-z0-9]+)*@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
  return regex.test(email.trim());
};

export interface PasswordRuleStatus {
  minLength: boolean;    // >= 8
  maxLength: boolean;    // <= 64
  uppercase: boolean;    // at least 1 [A-Z]
  lowercase: boolean;    // at least 1 [a-z]
  number: boolean;       // at least 1 [0-9]
  special: boolean;      // at least 1 special char
  noSpaces: boolean;     // no spaces
  score: number;         // 0 to 5
  isValid: boolean;      // all conditions met
  strengthLabel: 'Too Weak' | 'Weak' | 'Medium' | 'Strong' | 'Very Strong';
  strengthColor: string;
}

export const checkPasswordValidationRules = (pwd: string): PasswordRuleStatus => {
  const val = pwd || '';
  const minLength = val.length >= 8;
  const maxLength = val.length <= 64;
  const uppercase = /[A-Z]/.test(val);
  const lowercase = /[a-z]/.test(val);
  const number = /[0-9]/.test(val);
  const special = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(val);
  const noSpaces = val.length > 0 && !/\s/.test(val);

  let score = 0;
  if (minLength) score++;
  if (uppercase) score++;
  if (lowercase) score++;
  if (number) score++;
  if (special) score++;

  let strengthLabel: PasswordRuleStatus['strengthLabel'] = 'Too Weak';
  let strengthColor = '#EF4444';

  if (score === 5 && noSpaces && maxLength) {
    strengthLabel = 'Very Strong';
    strengthColor = '#059669';
  } else if (score === 4) {
    strengthLabel = 'Strong';
    strengthColor = '#10B981';
  } else if (score === 3) {
    strengthLabel = 'Medium';
    strengthColor = '#F59E0B';
  } else if (score === 2) {
    strengthLabel = 'Weak';
    strengthColor = '#F97316';
  }

  const isValid = minLength && maxLength && uppercase && lowercase && number && special && noSpaces;

  return {
    minLength,
    maxLength,
    uppercase,
    lowercase,
    number,
    special,
    noSpaces,
    score,
    isValid,
    strengthLabel,
    strengthColor,
  };
};

