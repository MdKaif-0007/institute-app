/**
 * Centralized design tokens inspired by a playful, rounded, progress-first mobile system.
 * Raw hex values live here and in tailwind.config.js so screens use semantic tokens/classes.
 */

export const COLORS = {
  // Brand & Action Colors
  primary: '#58CC02',
  primaryPressed: '#46A302',
  primaryTint: '#DDF7C8',

  secondary: '#1CB0F6',
  secondaryPressed: '#1899D6',
  secondaryTint: '#E5F6FE',

  danger: '#FF4B4B',
  dangerPressed: '#EA2B2B',
  dangerTint: '#FFE5E5',

  warning: '#FF9600',
  warningPressed: '#E07B00',
  warningTint: '#FFF3D6',

  reward: '#FFC800',
  rewardPressed: '#E5A900',
  rewardTint: '#FFF8D6',

  purple: '#CE82FF',
  purplePressed: '#A55EEA',
  purpleTint: '#F6EAFF',

  // Neutral Colors
  background: '#FFFFFF',
  surface: '#F7F7F7',
  surfaceRaised: '#FFFFFF',
  textPrimary: '#3C3C3C',
  textSecondary: '#777777',
  textDisabled: '#AFAFAF',
  border: '#E5E5E5',
  borderStrong: '#D4D4D4',
  track: '#E5E5E5',
  white: '#FFFFFF',

  // Semantic aliases for compatibility with icon/navigation props
  text: '#3C3C3C',
  textMuted: '#777777',
  textInverse: '#FFFFFF',
  success: '#58CC02',
  whatsapp: '#46A302',
  proGold: '#CC8800',
};

export const SPACING = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
};

export const RADII = {
  small: 8,
  medium: 12,
  large: 16,
  xlarge: 22,
  pill: 999,
};

export const TOUCH_TARGET = {
  minHeight: 48,
  buttonHeight: 54,
};
