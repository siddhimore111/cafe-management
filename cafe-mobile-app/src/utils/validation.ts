/**
 * Standard Form Validation Utilities for Cafe Mobile App
 * Covers text fields, numbers, currency, percentages, phones, emails, GSTINs, and IP addresses.
 */

/**
 * Validates non-empty string with optional minimum and maximum length
 */
export const isNonEmpty = (value: string | undefined | null, minLength = 1, maxLength = 255): boolean => {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length >= minLength && trimmed.length <= maxLength;
};

/**
 * Validates positive number (> 0)
 */
export const isPositiveNumber = (value: string | number | undefined | null): boolean => {
  if (value === undefined || value === null || value === '') return false;
  const num = typeof value === 'number' ? value : parseFloat(String(value).trim());
  return !isNaN(num) && isFinite(num) && num > 0;
};

/**
 * Validates non-negative number (>= 0)
 */
export const isNonNegativeNumber = (value: string | number | undefined | null): boolean => {
  if (value === undefined || value === null || value === '') return false;
  const num = typeof value === 'number' ? value : parseFloat(String(value).trim());
  return !isNaN(num) && isFinite(num) && num >= 0;
};

/**
 * Validates percentage (min to max, default 0 to 100)
 */
export const isValidPercentage = (
  value: string | number | undefined | null,
  min = 0,
  max = 100
): boolean => {
  if (value === undefined || value === null || value === '') return false;
  const num = typeof value === 'number' ? value : parseFloat(String(value).trim());
  return !isNaN(num) && isFinite(num) && num >= min && num <= max;
};

/**
 * Validates phone numbers (10 digits for Indian mobile numbers or standard international format)
 */
export const isValidPhone = (phone: string | undefined | null): boolean => {
  if (!phone) return false;
  const cleaned = phone.replace(/[\s\-\(\)\+]/g, '');
  // Allows 10 to 13 digits (standard mobile or with country code like 91)
  return /^\d{10,13}$/.test(cleaned);
};

/**
 * Validates email addresses
 */
export const isValidEmail = (email: string | undefined | null): boolean => {
  if (!email) return false;
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
};

/**
 * Validates Indian Goods and Services Tax Identification Number (15 alphanumeric characters)
 * Format: 2 state digits + 10 PAN alphanumeric + 1 entity digit + 'Z' + 1 checksum char
 */
export const isValidGstin = (gstin: string | undefined | null): boolean => {
  if (!gstin) return false;
  const cleaned = gstin.trim().toUpperCase();
  if (cleaned.length !== 15) return false;
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleaned);
};

/**
 * Validates IPv4 address or standard hostname (e.g. 192.168.1.79 or localhost)
 */
export const isValidIpOrHost = (ip: string | undefined | null): boolean => {
  if (!ip) return false;
  const clean = ip.trim().replace(/^https?:\/\//, '').replace(/:\d+.*$/, '');
  if (clean === 'localhost') return true;

  // IPv4 regex (0.0.0.0 to 255.255.255.255)
  const ipv4Pattern = /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  return ipv4Pattern.test(clean);
};

/**
 * Validates numeric security PIN (4 to 6 digits)
 */
export const isValidPin = (pin: string | undefined | null, minDigits = 4, maxDigits = 6): boolean => {
  if (!pin) return false;
  const trimmed = pin.trim();
  const regex = new RegExp(`^\\d{${minDigits},${maxDigits}}$`);
  return regex.test(trimmed);
};
