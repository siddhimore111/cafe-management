/**
 * ============================================================================
 * ESPRESSO BROWN + CREAM DESIGN SYSTEM TOKENS FOR CAFE SUITE
 * Warm Espresso • Oat Cream • Mocha • Caramel Gold Commercial Aesthetics
 * ============================================================================
 */

export const ESPRESSO_THEME = {
  // Exact Color Tokens
  espressoBrown: '#2B1B14',
  deepChocolate: '#241811',
  oatCream: '#F3E7D6',
  warmWhite: '#FFFFFF',
  mochaBrown: '#8B6A55',
  caramelGold: '#C9A36A',
  borderBeige: '#E6D8C6',
  primaryText: '#30231D',
  secondaryText: '#78685B',
  successGreen: '#218653',
  errorRed: '#C74646',

  // Canvas & Surfaces
  canvas: '#F3E7D6', // Oat Cream main warm background
  surface: '#FFFFFF', // Warm White cards, modals, dropdowns
  sidebar: '#2B1B14', // Espresso Brown primary sidebar & dark navigation
  sidebarDark: '#2B1B14', // Espresso Brown
  subtle: '#FAF4EB', // Softly tinted cream container fill
  hover: 'rgba(139, 106, 85, 0.08)', // Mocha subtle hover tint
  active: 'rgba(201, 163, 106, 0.16)', // Caramel gold subtle active tint

  // Hairlines & Dividers
  border: '#E6D8C6', // Border Beige card borders & dividers
  borderSubtle: 'rgba(139, 106, 85, 0.14)', // Subtle mocha outline
  borderHover: '#C9A36A', // Caramel Gold hover outline
  borderFocus: '#C9A36A', // Caramel Gold focus state

  // Ink Typography
  textPrimary: '#30231D', // Primary Text: Headings and important text
  textSecondary: '#78685B', // Secondary Text: Supporting labels & descriptions
  textPlaceholder: '#9E8E81', // Captions & placeholder text
  textMuted: '#78685B', // Supporting labels

  // Primary & Accent Actions
  primary: '#2B1B14', // Espresso Brown primary action button
  primaryHover: '#241811', // Deep Chocolate pressed/hover state
  primaryActionText: '#FFFFFF', // High-contrast warm white ink
  secondary: '#8B6A55', // Mocha Brown secondary accents
  accent: '#C9A36A', // Caramel Gold premium details & chart accents

  // Status Badges (Espresso-Harmonized Palette)
  badge: {
    success: {
      bg: '#EAF5EE',
      text: '#218653',
      border: '#C6E7D3',
    }, // Available, Settled, In-Stock, Approved
    warning: {
      bg: '#FDF6EA',
      text: '#9B620C',
      border: '#F3DCB4',
    }, // Occupied, Cooking, Pending, Partially Paid
    info: {
      bg: '#F4EDE3',
      text: '#8B6A55',
      border: '#E6D8C6',
    }, // Reserved, Takeaway, Delivery, Online
    danger: {
      bg: '#FDF0F0',
      text: '#C74646',
      border: '#F8C8C8',
    }, // Billed, Overdue, Cancelled, Damaged
    neutral: {
      bg: '#F3E7D6',
      text: '#78685B',
      border: '#E6D8C6',
    }, // Draft, Category tag, Offline, General
    gold: {
      bg: '#FAF3E8',
      text: '#C9A36A',
      border: '#F0DEC4',
    }, // Chef Special, VIP, Premium Selection
  },

  // Soft Warm Shadows
  shadow: {
    card: '0 2px 8px rgba(43, 27, 20, 0.05), 0 0 0 1px #E6D8C6',
    hover: '0 6px 18px rgba(43, 27, 20, 0.09), 0 0 0 1px #C9A36A',
    dropdown: '0 8px 24px rgba(43, 27, 20, 0.12), 0 0 0 1px #E6D8C6',
    modal: '0 20px 48px rgba(36, 24, 17, 0.22), 0 0 0 1px #E6D8C6',
  },

  // Geometric Radii
  radius: {
    sm: '6px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    pill: '9999px',
  },
} as const;

// Backwards-compatible export alias for any legacy imports
export const NOTION_THEME = ESPRESSO_THEME;
export type NotionTheme = typeof ESPRESSO_THEME;
export type EspressoTheme = typeof ESPRESSO_THEME;
