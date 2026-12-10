import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';

const VARIANT_CLASSES = {
  paid: {
    box: 'bg-primaryTint border-primary/40',
    text: 'text-primaryPressed',
    icon: 'checkmark-circle',
    iconColor: COLORS.primaryPressed,
  },
  present: {
    box: 'bg-primaryTint border-primary/40',
    text: 'text-primaryPressed',
    icon: 'checkmark-circle',
    iconColor: COLORS.primaryPressed,
  },
  due: {
    box: 'bg-warningTint border-warning/40',
    text: 'text-warningPressed',
    icon: 'time',
    iconColor: COLORS.warningPressed,
  },
  overdue: {
    box: 'bg-dangerTint border-danger/40',
    text: 'text-dangerPressed',
    icon: 'alert-circle',
    iconColor: COLORS.dangerPressed,
  },
  absent: {
    box: 'bg-dangerTint border-danger/40',
    text: 'text-dangerPressed',
    icon: 'close-circle',
    iconColor: COLORS.dangerPressed,
  },
  pro: {
    box: 'bg-rewardTint border-reward/60',
    text: 'text-warningPressed',
    icon: 'star',
    iconColor: COLORS.rewardPressed,
  },
  purple: {
    box: 'bg-purpleTint border-purple/50',
    text: 'text-purplePressed',
    icon: 'sparkles',
    iconColor: COLORS.purplePressed,
  },
  info: {
    box: 'bg-secondaryTint border-secondary/40',
    text: 'text-secondaryPressed',
    icon: 'information-circle',
    iconColor: COLORS.secondaryPressed,
  },
  neutral: {
    box: 'bg-surface border-border',
    text: 'text-textSecondary',
    icon: null,
    iconColor: COLORS.textSecondary,
  },
};

/**
 * Status & counter pill pairing icons with readable text (never color alone).
 */
export function Badge({ label, variant = 'neutral', showIcon = true, className = '' }) {
  const palette = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;
  return (
    <View
      className={`flex-row items-center gap-1 self-start rounded-full border-2 px-2.5 py-1 ${palette.box} ${className}`}
    >
      {showIcon && palette.icon ? (
        <Ionicons name={palette.icon} size={13} color={palette.iconColor} />
      ) : null}
      <Text className={`text-[12px] font-extrabold tracking-wide ${palette.text}`}>
        {label}
      </Text>
    </View>
  );
}

/**
 * Compact reward/milestone counter pill (streaks, collected goals, batch counters).
 */
export function RewardBadge({ icon = 'flame', count, label, tone = 'reward', className = '' }) {
  const tones = {
    reward: { box: 'bg-rewardTint border-reward/60', text: 'text-warningPressed', color: COLORS.rewardPressed },
    primary: { box: 'bg-primaryTint border-primary/40', text: 'text-primaryPressed', color: COLORS.primaryPressed },
    secondary: { box: 'bg-secondaryTint border-secondary/40', text: 'text-secondaryPressed', color: COLORS.secondaryPressed },
    purple: { box: 'bg-purpleTint border-purple/50', text: 'text-purplePressed', color: COLORS.purplePressed },
  };
  const palette = tones[tone] || tones.reward;

  return (
    <View
      accessibilityLabel={`${count} ${label || ''}`.trim()}
      className={`flex-row items-center gap-1.5 rounded-full border-2 px-3 py-1.5 ${palette.box} ${className}`}
    >
      <Ionicons name={icon} size={15} color={palette.color} />
      <Text className={`text-[13px] font-extrabold ${palette.text}`}>
        {count}
        {label ? ` ${label}` : ''}
      </Text>
    </View>
  );
}
