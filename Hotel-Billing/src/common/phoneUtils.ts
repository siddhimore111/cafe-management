/**
 * Phone number utilities for Indian mobile number validation and sanitization.
 */

/**
 * Sanitizes mobile input while typing or pasting.
 * Keeps only numeric digits and restricts length to a maximum of 10 digits.
 */
export const sanitizeMobileInput = (value: string): string => {
  if (!value) return '';
  return value.replace(/\D/g, '').slice(0, 10);
};

/**
 * Validates an Indian 10-digit mobile number.
 * Must contain exactly 10 digits and start with 6, 7, 8, or 9.
 */
export const isValidMobile = (value: string): boolean => {
  if (!value) return false;
  const digits = value.replace(/\D/g, '');
  return /^[6-9]\d{9}$/.test(digits);
};
