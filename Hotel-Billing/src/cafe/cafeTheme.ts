/**
 * ============================================================================
 * ESPRESSO BROWN + CREAM DESIGN SYSTEM TOKENS FOR CAFE SUITE
 * Color Palette:
 * - Canvas Background: #FFF8F0 (Oat Cream / Ivory)
 * - Primary Action & Accents: #C18553 (Warm Caramel / Cinnamon Amber)
 * - Secondary & Subheaders: #8C5B3D (Mocha Brown / Roast Walnut)
 * - Espresso Dark Roast: #332218 (Sidebar, High-Contrast Typography)
 * ============================================================================
 */

export const ESPRESSO_THEME = {
  // Exact Color Tokens from Uploaded Theme Swatches
  espressoBrown: '#332218',
  deepChocolate: '#241811',
  oatCream: '#FFF8F0',
  warmWhite: '#FFFFFF',
  mochaBrown: '#8C5B3D',
  caramelGold: '#C18553',
  borderBeige: '#EEDFCF',
  primaryText: '#332218',
  secondaryText: '#7B6252',
  successGreen: '#218653',
  errorRed: '#C74646',

  // Canvas & Surfaces
  canvas: '#FFF8F0', // #FFF8F0 main warm background
  surface: '#FFFFFF', // Clean White cards, modals, dropdowns
  sidebar: '#332218', // Espresso Brown primary sidebar & dark navigation
  sidebarDark: '#2D1C16',
  subtle: '#FAF0E4', // Softly tinted cream container fill
  hover: 'rgba(193, 133, 83, 0.08)', // Warm caramel subtle hover tint
  active: 'rgba(193, 133, 83, 0.16)', // Caramel gold subtle active tint

  // Hairlines & Dividers
  border: '#EEDFCF', // Warm border beige card borders & dividers
  borderSubtle: '#F6EDE2', // Subtle outline
  borderHover: '#C18553', // Warm Caramel hover outline
  borderFocus: '#C18553', // Warm Caramel focus state

  // Ink Typography
  textPrimary: '#332218', // Headings and high-contrast text
  textSecondary: '#7B6252', // Supporting labels & descriptions
  textPlaceholder: '#9E8575', // Captions & placeholder text
  textMuted: '#7B6252', // Supporting labels

  // Primary & Accent Actions
  primary: '#C18553', // Warm Caramel primary action button
  primaryHover: '#A5663D', // Deep caramel pressed/hover state
  primaryActionText: '#FFFFFF', // High-contrast white ink
  secondary: '#8C5B3D', // Mocha Brown secondary accents
  accent: '#C18553', // Warm Caramel premium details & chart accents

  // Status Badges (Harmonized Warm Palette)
  badge: {
    success: {
      bg: '#EDF5EE',
      text: '#218653',
      border: '#CCE6D1',
    }, // Available, Settled, In-Stock, Approved
    warning: {
      bg: '#FAF0E4',
      text: '#8C5B3D',
      border: '#E8CFB8',
    }, // Occupied, Cooking, Pending, Partially Paid
    info: {
      bg: '#FDF7F0',
      text: '#C18553',
      border: '#EEDFCF',
    }, // Reserved, Takeaway, Delivery, Online
    danger: {
      bg: '#FDF0EE',
      text: '#C74646',
      border: '#F8CAC4',
    }, // Billed, Overdue, Cancelled, Damaged
    neutral: {
      bg: '#FAF0E4',
      text: '#7B6252',
      border: '#EEDFCF',
    }, // Draft, Category tag, Offline, General
    gold: {
      bg: '#FAF0E4',
      text: '#C18553',
      border: '#DEC3AA',
    }, // Chef Special, VIP, Premium Selection
  },

  // Soft Warm Shadows
  shadow: {
    card: '0 2px 8px rgba(51, 34, 24, 0.05), 0 0 0 1px #EEDFCF',
    hover: '0 6px 18px rgba(51, 34, 24, 0.09), 0 0 0 1px #C18553',
    dropdown: '0 8px 24px rgba(51, 34, 24, 0.12), 0 0 0 1px #EEDFCF',
    modal: '0 20px 48px rgba(36, 24, 17, 0.22), 0 0 0 1px #EEDFCF',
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
