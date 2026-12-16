import {StyleSheet} from 'react-native';

/* ============================================================
   Global design tokens: white + teal

   Dark surfaces (landing, terminal) use TEAL + TEAL_DARK.
   Light surfaces (auth, setup) use WHITE + MIST with teal accents.

   Legacy keys (cream, sand, sandLine, mutedSand, creamSoft) are kept
   so other screens don't break, but they now map to cool, teal-tinted
   values instead of warm cream/sand.
   ============================================================ */

export const COLORS = {
  // Core palette
  teal: '#116A7B',
  tealDark: '#0B4C59',
  tealDeep: '#0E5A6A',
  softTeal: '#C2DEDC',
  white: '#FFFFFF',

  // New cool neutrals
  mist: '#EEF6F6', // segmented track, subtle fills
  field: '#F5FAFA', // input background
  line: '#D9E7E8', // borders and dividers
  offWhite: '#EAF2F3',
  ink: '#16313A',
  muted: '#5F7378',
  placeholder: '#9DB1B5',
  tealLine: '#2A7E8E',
  tealTextOnDark: '#8FBFC6',
  tealTextSoft: '#B9DADB',
  shadowDark: '#03242C',
  shadowTeal: '#0B4C59',

  // Legacy aliases (remapped to the cool palette)
  cream: '#F4FAFA', // used as text on teal, now a soft white
  creamSoft: '#F7FBFB',
  sand: '#BFD6D8',
  sandLine: '#D9E7E8',
  mutedSand: '#6B8A90',
  shadowWarm: '#0B4C59',

  // Feedback
  error: '#C2543E',
  errorBg: '#FBE9E5',
  errorText: '#9A3B28',
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
};

export const RADIUS = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
};

/* ============================================================
   Shared styles. Screens compose these and add their own.
   ============================================================ */

export const g = StyleSheet.create({
  /* Screens */

  screenLight: {
    flex: 1,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },

  screenDark: {
    flex: 1,
    backgroundColor: COLORS.teal,
    overflow: 'hidden',
  },

  scroll: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
  },

  /* Type */

  titleLight: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1,
    fontWeight: '800',
    color: COLORS.ink,
  },

  titleDark: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1,
    fontWeight: '800',
    color: COLORS.white,
  },

  subtitleLight: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.muted,
    marginTop: 12,
  },

  subtitleDark: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.tealTextSoft,
    marginTop: 12,
  },

  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },

  /* Cards */

  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },

  cardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },

  cardSubtitle: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
    marginTop: 4,
  },

  /* Inputs */

  inputWrapper: {
    height: 56,
    borderRadius: 16,
    backgroundColor: COLORS.field,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 10,
    paddingRight: 14,
  },

  inputWrapperFocused: {
    borderColor: COLORS.teal,
    backgroundColor: COLORS.white,
  },

  input: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    color: COLORS.ink,
  },

  inputIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.softTeal,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  inputIconText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.teal,
  },

  /* Progress */

  progressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.offWhite,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: COLORS.teal,
  },

  /* Rows */

  rowTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },

  rowDescription: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.muted,
    marginTop: 2,
  },

  /* Misc */

  footerNote: {
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    color: COLORS.muted,
    marginTop: 14,
  },

  linkText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.teal,
  },

  mono: {
    fontFamily: 'monospace',
  },
});

const theme = {COLORS, SPACING, RADIUS, g};

export default theme;
