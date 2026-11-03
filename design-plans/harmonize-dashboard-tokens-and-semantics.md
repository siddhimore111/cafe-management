# Harmonize Dashboard Semantic Status Colors and Theme Tokens

Written against: ebfdb0b080034a28fb927f6ddcad821d3cb92195

## Evidence chain

- Surface: `hotel-billing-cafe-management/cafe-mobile-app/src/screens/DashboardScreen.tsx`
- Problem:
  1. The Table Occupancy panel header tag uses `occupancyRate > 75 ? COLORS.warning : COLORS.success` (L584) while the circular gauge within the same card uses `occupancyRate > 80 ? COLORS.error : occupancyRate > 50 ? COLORS.warning : COLORS.success` (L598), causing conflicting color signals between 51% and 75% and above 80%.
  2. The Quick Operations Hub Purchases card uses hardcoded non-system Tailwind hex values `{ backgroundColor: '#FFF7ED' }` and `<Feather color="#EA580C" />` (L411-L412), contradicting sibling cards that consume canonical theme tokens.
  3. SVG 7-Day Trend chart gridlines and Table Occupancy gauge background ring use hardcoded `#FAF0E4` and `#EEDFCF` (L466-L469, L593), bypassing `COLORS.subtle` and `COLORS.border`.
- Design evidence: `hotel-billing-cafe-management/cafe-mobile-app/src/theme/cafeTheme.ts` (governing token definitions for `COLORS.warning`, `COLORS.warningBg`, `COLORS.subtle`, `COLORS.border`, `COLORS.error`, `COLORS.success`)
- Owner: `hotel-billing-cafe-management/cafe-mobile-app/src/theme/cafeTheme.ts`
- Scope and affected surfaces: `hotel-billing-cafe-management/cafe-mobile-app/src/screens/DashboardScreen.tsx`
- Uncertainty: none

## Design decision

Harmonize the Table Occupancy header badge color logic with the circular gauge threshold so both visual elements reflect identical semantic states across all occupancy percentages (`> 80 ? COLORS.error : > 50 ? COLORS.warning : COLORS.success`). Replace all hardcoded raw hex colors in the Quick Operations Hub and SVG primitives with their corresponding canonical tokens from `cafeTheme.ts`.

## Reuse

- `COLORS.warning`, `COLORS.warningBg`, `COLORS.subtle`, `COLORS.border`, `COLORS.error`, `COLORS.success` from `../theme/cafeTheme`
- Exemplar: Sibling hub cards in `DashboardScreen.tsx` (L422-L435) consuming `COLORS.subtle` / `COLORS.primary` and `COLORS.infoBg` / `COLORS.info`.

## Changes

1. `hotel-billing-cafe-management/cafe-mobile-app/src/screens/DashboardScreen.tsx`
   - Change:
     1. In Table Occupancy `panelTag` (L584), update color condition from:
        `{ color: occupancyRate > 75 ? COLORS.warning : COLORS.success }`
        to:
        `{ color: occupancyRate > 80 ? COLORS.error : occupancyRate > 50 ? COLORS.warning : COLORS.success }`.
     2. In Quick Operations Hub Purchases card (L411-L412), replace:
        `<View style={[styles.hubIconWrap, { backgroundColor: '#FFF7ED' }]}>`
        `<Feather name="shopping-cart" size={20} color="#EA580C" />`
        with:
        `<View style={[styles.hubIconWrap, { backgroundColor: COLORS.warningBg }]}>`
        `<Feather name="shopping-cart" size={20} color={COLORS.warning} />`.
     3. In 7-Day Sales Trend SVG (L466-L469), replace:
        `<Line x1="10" y1="20" x2={SCREEN_WIDTH - 74} y2="20" stroke="#FAF0E4" strokeDasharray="3 3" />`
        `<Line x1="10" y1="70" x2={SCREEN_WIDTH - 74} y2="70" stroke="#FAF0E4" strokeDasharray="3 3" />`
        `<Line x1="10" y1="120" x2={SCREEN_WIDTH - 74} y2="120" stroke="#EEDFCF" />`
        with:
        `<Line x1="10" y1="20" x2={SCREEN_WIDTH - 74} y2="20" stroke={COLORS.subtle} strokeDasharray="3 3" />`
        `<Line x1="10" y1="70" x2={SCREEN_WIDTH - 74} y2="70" stroke={COLORS.subtle} strokeDasharray="3 3" />`
        `<Line x1="10" y1="120" x2={SCREEN_WIDTH - 74} y2="120" stroke={COLORS.border} />`.
     4. In Table Occupancy circular gauge (L593), replace:
        `<Circle cx="50" cy="50" r="40" stroke="#FAF0E4" strokeWidth="10" fill="none" />`
        with:
        `<Circle cx="50" cy="50" r="40" stroke={COLORS.subtle} strokeWidth="10" fill="none" />`.
   - Preserve: Card layouts, dimensions, data calculations, GSAP animation wrappers, and overall screen layout.
   - Verify: At 60% occupancy both the badge text and gauge ring render amber (`#8C5B3D`), at > 80% both render red (`#C74646`), and under 50% both render green (`#218653`). Quick Operations Hub cards all consume unified theme tokens.

## Scope

- Inherit: `DashboardScreen.tsx`
- Verify: `DashboardScreen.tsx` visual rendering
- Exclude: Functional calculation of occupancy rate or payments; all other screens.

## Validation

- Product: Table Occupancy card and Quick Operations Hub cards render unified, non-conflicting colors matching the Espresso cafe theme.
- Interface: View `DashboardScreen` across various table occupancy rates (<50%, 51-80%, >80%); inspect Quick Operations Hub cards.
- System: Confirm complete elimination of unmapped hex literals in `DashboardScreen.tsx` and 100% adherence to `cafeTheme.ts`.
- Repository: Run TypeScript typecheck command:
  `& ".\hotel-billing-cafe-management\cafe-mobile-app\node_modules\.bin\tsc.cmd" --noEmit -p "hotel-billing-cafe-management\cafe-mobile-app\tsconfig.json"` → exits 0.

## Stop conditions

- Stop if `cafeTheme.ts` tokens change or if `occupancyRate` scale is modified by upstream API.

## Design documentation

- After acceptance and validation: None required; this enforces compliance with existing `cafeTheme.ts` tokens.
