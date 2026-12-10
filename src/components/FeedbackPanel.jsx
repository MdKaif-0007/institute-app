import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';

const PANEL_THEMES = {
  success: {
    box: 'border-primary/40 bg-primaryTint',
    title: 'text-primaryPressed',
    body: 'text-textPrimary',
    icon: 'checkmark-circle',
    iconColor: COLORS.primaryPressed,
  },
  error: {
    box: 'border-danger/40 bg-dangerTint',
    title: 'text-dangerPressed',
    body: 'text-textPrimary',
    icon: 'alert-circle',
    iconColor: COLORS.dangerPressed,
  },
  warning: {
    box: 'border-warning/40 bg-warningTint',
    title: 'text-warningPressed',
    body: 'text-textPrimary',
    icon: 'time',
    iconColor: COLORS.warningPressed,
  },
  info: {
    box: 'border-secondary/40 bg-secondaryTint',
    title: 'text-secondaryPressed',
    body: 'text-textPrimary',
    icon: 'information-circle',
    iconColor: COLORS.secondaryPressed,
  },
};

export function FeedbackPanel({
  variant = 'success',
  title,
  message,
  children,
  className = '',
}) {
  const theme = PANEL_THEMES[variant] || PANEL_THEMES.success;

  return (
    <View
      accessibilityRole="alert"
      className={`rounded-2xl border-2 p-3.5 ${theme.box} ${className}`}
    >
      <View className="flex-row items-start gap-2.5">
        <Ionicons name={theme.icon} size={22} color={theme.iconColor} />
        <View className="flex-1">
          {title ? (
            <Text className={`text-[15px] font-extrabold ${theme.title}`}>
              {title}
            </Text>
          ) : null}
          {message ? (
            <Text className={`mt-0.5 text-[13px] font-medium leading-5 ${theme.body}`}>
              {message}
            </Text>
          ) : null}
        </View>
      </View>
      {children ? <View className="mt-3">{children}</View> : null}
    </View>
  );
}
