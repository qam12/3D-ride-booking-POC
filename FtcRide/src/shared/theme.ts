import { StatusBar } from 'react-native';

/** The one look shared by every screen. */
export const COLORS = {
  text: '#12170c',
  mutedText: '#59604f',
  surface: '#ffffff',
  panel: '#f0f4e6',
  border: '#e4e9d8',
  track: '#e2e6d4',
  tick: '#c3c8b4',
  lime: '#c0f11c',
  dark: '#12170c',
  onDark: '#ffffff',
  mapBackdrop: '#efede8',
} as const;

/**
 * Android finds these as assets/fonts/<name>.ttf and <name>_bold.ttf, so the
 * weight has to be 700 for the bold files. See docs/licences.
 */
export const FONTS = {
  display: { fontFamily: 'Bricolage', fontWeight: '700' },
  strong: { fontFamily: 'Inter', fontWeight: '700' },
  body: { fontFamily: 'Inter', fontWeight: '400' },
} as const;

export const CARD_RADIUS = 34;
/** Space around the cards that float over the bottom of the map. */
export const CARD_MARGIN = 12;
/** Space beside the controls at the top. */
export const SCREEN_MARGIN = 16;
export const FLOATING_BUTTON = 52;
/** The map runs behind the status bar; controls start below it. */
export const TOP_INSET = (StatusBar.currentHeight ?? 0) + 10;

export const CARD_SHADOW = {
  elevation: 5,
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.16,
  shadowRadius: 10,
} as const;
