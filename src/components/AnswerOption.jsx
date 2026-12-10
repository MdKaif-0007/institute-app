import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';

const OPTION_STATES = {
  default: {
    box: 'border-border bg-white',
    title: 'text-textPrimary',
    sub: 'text-textSecondary',
    icon: null,
    iconColor: COLORS.textSecondary,
  },
  selected: {
    box: 'border-secondary bg-secondaryTint',
    title: 'text-secondaryPressed',
    sub: 'text-textSecondary',
    icon: 'checkmark-circle',
    iconColor: COLORS.secondaryPressed,
  },
  correct: {
    box: 'border-primary bg-primaryTint',
    title: 'text-primaryPressed',
    sub: 'text-textPrimary',
    icon: 'checkmark-circle',
    iconColor: COLORS.primaryPressed,
  },
  incorrect: {
    box: 'border-danger bg-dangerTint',
    title: 'text-dangerPressed',
    sub: 'text-textPrimary',
    icon: 'close-circle',
    iconColor: COLORS.dangerPressed,
  },
  disabled: {
    box: 'border-border bg-surface opacity-60',
    title: 'text-textDisabled',
    sub: 'text-textDisabled',
    icon: null,
    iconColor: COLORS.textDisabled,
  },
};

/**
 * Large tappable option row with clear selected, correct, incorrect, and disabled states.
 */
export function AnswerOption({
  label,
  subtitle,
  state = 'default',
  rightSlot,
  onPress,
  disabled = false,
  accessibilityLabel,
  className = '',
}) {
  const effectiveState = disabled ? 'disabled' : state;
  const palette = OPTION_STATES[effectiveState] || OPTION_STATES.default;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{
        disabled,
        selected: effectiveState === 'selected' || effectiveState === 'correct',
      }}
      className={`min-h-[56px] flex-row items-center justify-between gap-3 rounded-2xl border-2 border-b-4 px-4 py-3 active:opacity-90 ${palette.box} ${className}`}
    >
      <View className="flex-1">
        <Text className={`text-[16px] font-bold ${palette.title}`}>{label}</Text>
        {subtitle ? (
          <Text className={`mt-0.5 text-[13px] font-medium ${palette.sub}`}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {rightSlot || (palette.icon ? (
        <Ionicons name={palette.icon} size={22} color={palette.iconColor} />
      ) : null)}
    </Pressable>
  );
}
