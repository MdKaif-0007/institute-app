/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './src/**/*.{js,jsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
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

        background: '#FFFFFF',
        surface: '#F7F7F7',
        surfaceRaised: '#FFFFFF',
        textPrimary: '#3C3C3C',
        textSecondary: '#777777',
        textDisabled: '#AFAFAF',
        border: '#E5E5E5',
        track: '#E5E5E5',
      },
    },
  },
  plugins: [],
};
