import React from 'react';
import { Pressable, View } from 'react-native';

/**
 * Tactile rounded card with crisp 2px border and subtle bottom lip.
 */
export function LessonCard({
  children,
  onPress,
  tone = 'default',
  accessibilityLabel,
  className = '',
}) {
  const tones = {
    default: 'border-border bg-white',
    soft: 'border-border bg-surface',
    primary: 'border-primary/40 bg-primaryTint',
    secondary: 'border-secondary/40 bg-secondaryTint',
    purple: 'border-purple/50 bg-purpleTint',
    reward: 'border-reward/60 bg-rewardTint',
  };

  const baseClass = `rounded-2xl border-2 border-b-4 p-4 ${tones[tone] || tones.default} ${className}`;

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        className={`${baseClass} active:opacity-90`}
      >
        {children}
      </Pressable>
    );
  }

  return <View className={baseClass}>{children}</View>;
}
