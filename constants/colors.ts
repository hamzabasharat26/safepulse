// constants/colors.ts
export const Colors = {
  // ── Backgrounds ─────────────────────────────────────────────────────
  bgBase:          '#FFFFFF',   // Pure white — dominant surface
  bgSubtle:        '#F8FAFF',   // Cards, inputs, alternate sections
  bgMuted:         '#F1F5F9',   // Sidebar, secondary panels
  bgOverlay:       'rgba(15,23,42,0.4)', // Modal overlay

  // ── Primary brand — Trust Blue ───────────────────────────────────────
  primary:         '#1D4ED8',   // Main brand, CTAs, active nav items
  primaryDark:     '#1E3A8A',   // Hero gradient end, pressed state
  primaryDeep:     '#0F2A6B',   // Hero gradient darkest point
  primaryLight:    '#DBEAFE',   // Tinted backgrounds, badges
  primaryHover:    '#1E40AF',   // Hover on desktop

  // ── Text ─────────────────────────────────────────────────────────────
  textPrimary:     '#0F172A',   // Near black — headings, key labels
  textSecondary:   '#475569',   // Body text, descriptions
  textTertiary:    '#94A3B8',   // Placeholders, timestamps, hints
  textOnDark:      '#FFFFFF',   // Text on blue/dark surfaces
  textOnDarkMuted: 'rgba(255,255,255,0.75)',

  // ── Borders and dividers ──────────────────────────────────────────────
  border:          '#E2E8F0',   // Standard card and input borders
  borderStrong:    '#CBD5E1',   // Focused inputs, stronger dividers
  borderLight:     '#F1F5F9',   // Very subtle separators

  // ── Masked text — the key design decision ────────────────────────────
  masked:          '#7C3AED',   // Violet bullet characters — "protected"
  maskedBg:        '#F5F3FF',   // Background of masked field area

  // ── Semantic colours ──────────────────────────────────────────────────
  // Message / email action
  message:         '#0D9488',   // Teal
  messageDark:     '#0F766E',
  messageLight:    '#F0FDFA',

  // Callback / call action
  callback:        '#059669',   // Emerald
  callbackDark:    '#047857',
  callbackLight:   '#ECFDF5',

  // Location action
  location:        '#D97706',   // Amber
  locationDark:    '#B45309',
  locationLight:   '#FFFBEB',

  // Emergency / scan type
  scan:            '#1D4ED8',   // Blue
  scanLight:       '#DBEAFE',

  // Success state
  success:         '#059669',
  successLight:    '#ECFDF5',

  // Warning state
  warning:         '#D97706',
  warningLight:    '#FFFBEB',

  // Danger / destructive
  danger:          '#DC2626',
  dangerDark:      '#B91C1C',
  dangerLight:     '#FEF2F2',

  // Emergency hero gradient stops
  heroGradStart:   '#1D4ED8',
  heroGradMid:     '#1E3A8A',
  heroGradEnd:     '#0F2A6B',
} as const;
