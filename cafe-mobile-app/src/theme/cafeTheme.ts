export const COLORS = {
  canvas: '#FFF8F0',
  surface: '#FFFFFF',
  sidebar: '#332218',
  subtle: '#FAF0E4',

  primary: '#C18553',
  primaryHover: '#A5663D',
  secondary: '#8C5B3D',
  accent: '#C18553',

  textPrimary: '#332218',
  textSecondary: '#7B6252',
  textPlaceholder: '#9E8575',
  textOnPrimary: '#FFFFFF',

  border: '#EEDFCF',
  borderSubtle: '#F6EDE2',
  borderFocus: '#C18553',

  success: '#218653',
  successBg: '#EDF5EE',
  warning: '#8C5B3D',
  warningBg: '#FAF0E4',
  error: '#C74646',
  errorBg: '#FDF0EE',
  info: '#3B82F6',
  infoBg: '#EFF6FF',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const FONT_SIZES = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 17,
  lg: 20,
  xl: 24,
  xxl: 28,
};

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 9999,
};

export const SHADOWS = {
  card: {
    shadowColor: '#332218',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },
  modal: {
    shadowColor: '#241811',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 8,
  },
};

export const TABLE_STATUS_COLOR: Record<string, { bg: string; text: string; border: string }> = {
  AVAILABLE: { bg: '#EDF5EE', text: '#218653', border: '#CCE6D1' },
  OCCUPIED: { bg: '#FAF0E4', text: '#8C5B3D', border: '#E8CFB8' },
  RESERVED: { bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' },
  BILLING: { bg: '#FDF0EE', text: '#C74646', border: '#F8CAC4' },
  CLEANING: { bg: '#F3F4F6', text: '#6B7280', border: '#E5E7EB' },
};
