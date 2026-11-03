/**
 * Standard Form Validation Utilities for Cafe Mobile App
 * Covers text fields, numbers, currency, percentages, phones, emails, GSTINs, and IP addresses.
 * Provides real-time field validators with themed feedback.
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

// =========================================================================
// Real-Time Form Field Evaluators (Return error string or null)
// =========================================================================

export const validateRequired = (val: string | undefined | null, fieldName = 'This field'): string | null => {
  if (!val || !val.trim()) return `${fieldName} is required`;
  return null;
};

export const validatePhone = (phone: string | undefined | null, required = true): string | null => {
  if (!phone || !phone.trim()) {
    return required ? 'Enter a valid 10-digit mobile number' : null;
  }
  const clean = phone.replace(/[\s\-\(\)\+]/g, '');
  if (!/^\d{10}$/.test(clean)) {
    return 'Enter a valid 10-digit mobile number';
  }
  return null;
};

export const validateEmail = (email: string | undefined | null, required = false): string | null => {
  if (!email || !email.trim()) {
    return required ? 'Enter a valid email address' : null;
  }
  if (!isValidEmail(email)) {
    return 'Enter a valid email address';
  }
  return null;
};

export const validatePincode = (pincode: string | undefined | null, required = false): string | null => {
  if (!pincode || !pincode.trim()) {
    return required ? 'Enter a valid 6-digit pincode' : null;
  }
  const clean = pincode.trim();
  if (!/^\d{6}$/.test(clean)) {
    return 'Enter a valid 6-digit pincode';
  }
  return null;
};

export const validateGstin = (gstin: string | undefined | null, required = false): string | null => {
  if (!gstin || !gstin.trim()) {
    return required ? 'Enter a valid 15-character GSTIN' : null;
  }
  if (!isValidGstin(gstin)) {
    return 'Enter a valid 15-character GSTIN';
  }
  return null;
};

export const validateFssai = (fssai: string | undefined | null, required = false): string | null => {
  if (!fssai || !fssai.trim()) {
    return required ? 'Enter a valid 14-digit FSSAI license number' : null;
  }
  const clean = fssai.trim();
  if (!/^\d{14}$/.test(clean)) {
    return 'Enter a valid 14-digit FSSAI license number';
  }
  return null;
};

export const validatePositiveNumber = (val: string | number | undefined | null, fieldName = 'Price'): string | null => {
  if (val === undefined || val === null || val === '') {
    return `${fieldName} is required`;
  }
  const num = typeof val === 'number' ? val : parseFloat(String(val).trim());
  if (isNaN(num) || num <= 0) {
    return `${fieldName} must be greater than 0`;
  }
  return null;
};

export const validatePositiveInt = (val: string | number | undefined | null, fieldName = 'Value'): string | null => {
  if (val === undefined || val === null || val === '') {
    return `${fieldName} is required`;
  }
  const num = typeof val === 'number' ? val : parseInt(String(val).trim(), 10);
  if (isNaN(num) || num < 1) {
    return `${fieldName} must be at least 1`;
  }
  return null;
};

export const validateDateFormat = (dateStr: string | undefined | null): string | null => {
  if (!dateStr || !dateStr.trim()) return 'Date must be in YYYY-MM-DD format';
  const clean = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return 'Date must be in YYYY-MM-DD format';
  }
  const d = new Date(clean);
  if (isNaN(d.getTime())) {
    return 'Date must be in YYYY-MM-DD format';
  }
  return null;
};

export const validateDateRange = (start: string | undefined | null, end: string | undefined | null): string | null => {
  const startErr = validateDateFormat(start);
  if (startErr) return startErr;
  const endErr = validateDateFormat(end);
  if (endErr) return endErr;
  if (start! > end!) {
    return 'End date must be on or after start date';
  }
  return null;
};

export const validatePin = (pin: string | undefined | null): string | null => {
  if (!pin || !pin.trim()) return 'PIN must be 4 numeric digits';
  if (!/^\d{4}$/.test(pin.trim())) {
    return 'PIN must be 4 numeric digits';
  }
  return null;
};

export const validateIpAddress = (ip: string | undefined | null): string | null => {
  if (!ip || !ip.trim()) return 'Enter a valid IP address';
  if (!isValidIpOrHost(ip)) {
    return 'Enter a valid IP address';
  }
  return null;
};
