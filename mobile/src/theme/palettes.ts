/**
 * 60 / 30 / 10:
 *  - dominant  (60%) — screen backgrounds
 *  - secondary (30%) — header band, bottom panels, sheets: the strong, structural colour
 *  - accent    (10%) — calls to action, checkboxes, progress: light caramel, used sparingly
 * Text on the accent is dark on purpose: white on light caramel fails WCAG contrast.
 * The look is a chocolate box: two-tone cream background with faint caramel drizzle,
 * components shaped like chocolate pieces (bevelled edge, half-round grooves).
 */
export type ThemeName = 'light' | 'dark' | 'contrast';

export interface Palette {
  dominant: string;
  dominantAlt: string; // second background tone (lower part of the screen)
  surface: string; // cards sitting on the dominant colour
  border: string;
  text: string;
  textMuted: string;

  secondary: string;
  onSecondary: string;
  onSecondaryMuted: string;
  secondaryRaised: string; // inputs / chips placed on the secondary colour

  accent: string;
  accentPressed: string;
  accentEdge: string; // darker bottom edge of caramel pieces (3:1 against the background)
  onAccent: string;
  accentSoft: string; // tinted backgrounds (selected chip, checked task)

  danger: string;
  onDanger: string;
  overlay: string;
  statusBar: 'light' | 'dark';

  /** false: no drizzle or grooves (high contrast) */
  decor: boolean;
  drizzle: string; // caramel lines on the background
  drizzleOnSecondary: string; // caramel lines on chocolate bands
  groove: string; // half-round grooves on pieces
  grooveLight: string; // light edge under each groove (embossed look)
}

export const palettes: Record<ThemeName, Palette> = {
  // Cream and latte background, dark-chocolate bands, light-caramel accent.
  light: {
    dominant: '#FBF3E8',
    dominantAlt: '#F3E3CC',
    surface: '#FFFBF5',
    border: '#EBD5B5',
    text: '#2B1A10',
    textMuted: '#73533C',

    secondary: '#3A2417',
    onSecondary: '#FBEFDF',
    onSecondaryMuted: '#DDBF9C',
    secondaryRaised: '#4C3122',

    accent: '#E2A85C',
    accentPressed: '#CF934A',
    accentEdge: '#B27A36',
    onAccent: '#2B1709',
    accentSoft: '#F7E4C6',

    danger: '#B42318',
    onDanger: '#FFFFFF',
    overlay: 'rgba(43, 26, 16, 0.55)',
    statusBar: 'dark',

    decor: true,
    drizzle: 'rgba(205, 146, 74, 0.2)',
    drizzleOnSecondary: 'rgba(226, 168, 92, 0.2)',
    groove: '#EAD3B2',
    grooveLight: '#FFFFFF',
  },
  // Dark chocolate throughout, caramel accent.
  dark: {
    dominant: '#18110C',
    dominantAlt: '#21170F',
    surface: '#2A1D14',
    border: '#3D2B1E',
    text: '#FBEEDD',
    textMuted: '#C9A584',

    secondary: '#2E1F15',
    onSecondary: '#FBEBD6',
    onSecondaryMuted: '#D2AF8C',
    secondaryRaised: '#402C1F',

    accent: '#E9B872',
    accentPressed: '#F2C98E',
    accentEdge: '#B98A4A',
    onAccent: '#24130A',
    accentSoft: '#3E2B19',

    danger: '#FF7B6E',
    onDanger: '#1A0503',
    overlay: 'rgba(0, 0, 0, 0.65)',
    statusBar: 'light',

    decor: true,
    drizzle: 'rgba(233, 184, 114, 0.11)',
    drizzleOnSecondary: 'rgba(233, 184, 114, 0.15)',
    groove: '#1D140D',
    grooveLight: 'rgba(255, 230, 200, 0.10)',
  },
  // No decoration: plain black and white with a bright caramel accent.
  contrast: {
    dominant: '#000000',
    dominantAlt: '#000000',
    surface: '#0B0B0B',
    border: '#FFFFFF',
    text: '#FFFFFF',
    textMuted: '#E6E6E6',

    secondary: '#1A1A1A',
    onSecondary: '#FFFFFF',
    onSecondaryMuted: '#F0F0F0',
    secondaryRaised: '#2E2E2E',

    accent: '#FFC66B',
    accentPressed: '#FFD794',
    accentEdge: '#FFC66B',
    onAccent: '#000000',
    accentSoft: '#3A2800',

    danger: '#FF8A80',
    onDanger: '#000000',
    overlay: 'rgba(0, 0, 0, 0.8)',
    statusBar: 'light',

    decor: false,
    drizzle: 'transparent',
    drizzleOnSecondary: 'transparent',
    groove: 'transparent',
    grooveLight: 'transparent',
  },
};
