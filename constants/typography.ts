// constants/typography.ts
export const Typography = {
  // Display — dashboard stat numbers
  display:    { fontSize: 42, lineHeight: 50, fontFamily: 'PlusJakartaSans_700Bold' },
  // Page headings
  h1:         { fontSize: 28, lineHeight: 36, fontFamily: 'PlusJakartaSans_700Bold' },
  h2:         { fontSize: 22, lineHeight: 30, fontFamily: 'PlusJakartaSans_700Bold' },
  h3:         { fontSize: 18, lineHeight: 26, fontFamily: 'PlusJakartaSans_600SemiBold' },
  h4:         { fontSize: 16, lineHeight: 24, fontFamily: 'PlusJakartaSans_600SemiBold' },
  // Body
  bodyLarge:  { fontSize: 16, lineHeight: 26, fontFamily: 'PlusJakartaSans_400Regular' },
  body:       { fontSize: 15, lineHeight: 24, fontFamily: 'PlusJakartaSans_400Regular' },
  bodyBold:   { fontSize: 15, lineHeight: 24, fontFamily: 'PlusJakartaSans_600SemiBold' },
  // Supporting
  small:      { fontSize: 13, lineHeight: 20, fontFamily: 'PlusJakartaSans_400Regular' },
  smallBold:  { fontSize: 13, lineHeight: 20, fontFamily: 'PlusJakartaSans_600SemiBold' },
  tiny:       { fontSize: 11, lineHeight: 16, fontFamily: 'PlusJakartaSans_400Regular' },
  label:      { fontSize: 12, lineHeight: 16, fontFamily: 'PlusJakartaSans_600SemiBold',
                letterSpacing: 0.5 },
  mono:       { fontSize: 13, lineHeight: 20, fontFamily: 'PlusJakartaSans_400Regular',
                letterSpacing: 0.5 },
} as const;
