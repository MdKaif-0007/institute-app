import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';

const BUTTON_THEMES = {
  primary: {
    container: 'bg-primary border-primaryPressed',
    pressed: 'bg-primaryPressed border-primaryPressed',
    text: 'text-white',
    spinner: COLORS.white,
  },
  success: {
    container: 'bg-primary border-primaryPressed',
    pressed: 'bg-primaryPressed border-primaryPressed',
    text: 'text-white',
    spinner: COLORS.white,
  },
  secondary: {
    container: 'bg-secondary border-secondaryPressed',
    pressed: 'bg-secondaryPressed border-secondaryPressed',
    text: 'text-white',
    spinner: COLORS.white,
  },
  whatsapp: {
    container: 'bg-primary border-primaryPressed',
    pressed: 'bg-primaryPressed border-primaryPressed',
    text: 'text-white',
    spinner: COLORS.white,
  },
  danger: {
    container: 'bg-danger border-dangerPressed',
    pressed: 'bg-dangerPressed border-dangerPressed',
    text: 'text-white',
    spinner: COLORS.white,
  },
  purple: {
    container: 'bg-purple border-purplePressed',
    pressed: 'bg-purplePressed border-purplePressed',
    text: 'text-white',
    spinner: COLORS.white,
  },
  outline: {
    container: 'bg-white border-border',
    pressed: 'bg-surface border-border',
    text: 'text-secondary',
    spinner: COLORS.secondary,
  },
  subtle: {
    container: 'bg-surface border-border',
    pressed: 'bg-border border-border',
    text: 'text-textPrimary',
    spinner: COLORS.textPrimary,
  },
};

export function PrimaryButton({
  title,
  onPress,
  variant = 'primary',
  icon = null,
  loading = false,
  disabled = false,
  compact = false,
  accessibilityLabel,
  accessibilityHint,
  className = '',
  style,
}) {
  const [pressed, setPressed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const theme = BUTTON_THEMES[variant] || BUTTON_THEMES.primary;
  const isDisabled = disabled || loading;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  const isDown = pressed && !isDisabled;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        !reduceMotion && isDown ? { transform: [{ translateY: 2 }] } : undefined,
        style,
      ]}
      className={`items-center justify-center rounded-2xl border-2 ${
        isDisabled
          ? 'border-border border-b-2 bg-border'
          : `${isDown ? 'border-b-2' : 'border-b-4'} ${
              isDown ? theme.pressed : theme.container
            }`
      } ${compact ? 'min-h-[44px] px-3.5' : 'min-h-[54px] px-4'} ${className}`}
    >
      {loading ? (
        <ActivityIndicator
          color={isDisabled ? COLORS.textDisabled : theme.spinner}
          size="small"
        />
      ) : (
        <View className="flex-row items-center justify-center">
          {icon ? <View className="mr-2">{icon}</View> : null}
          <Text
            className={`font-extrabold tracking-wide ${
              compact ? 'text-[14px]' : 'text-[16px]'
            } ${isDisabled ? 'text-textDisabled' : theme.text}`}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
