import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const FILL_CLASSES = {
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  reward: 'bg-reward',
  purple: 'bg-purple',
  danger: 'bg-danger',
};

export function ProgressBar({
  progress = 0, // 0 to 1
  label,
  valueText,
  color = 'primary',
  heightClass = 'h-3.5',
  className = '',
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const pct = Math.round(clamped * 100);
  const animatedProgress = useSharedValue(clamped);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  useEffect(() => {
    animatedProgress.value = withTiming(clamped, {
      duration: reduceMotion ? 0 : 320,
      easing: Easing.out(Easing.cubic),
    });
  }, [clamped, reduceMotion, animatedProgress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(animatedProgress.value * 100, animatedProgress.value > 0 ? 6 : 0)}%`,
  }));

  const fillBg = FILL_CLASSES[color] || FILL_CLASSES.primary;

  return (
    <View
      className={className}
      accessibilityRole="progressbar"
      accessibilityLabel={label || 'Progress'}
      accessibilityValue={{ min: 0, max: 100, now: pct, text: valueText || `${pct}%` }}
    >
      {label || valueText ? (
        <View className="mb-1.5 flex-row items-center justify-between">
          {label ? (
            <Text className="text-[13px] font-bold text-textPrimary">{label}</Text>
          ) : (
            <View />
          )}
          {valueText ? (
            <Text className="text-[12px] font-extrabold text-textSecondary">
              {valueText}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View className={`w-full overflow-hidden rounded-full bg-track ${heightClass}`}>
        <Animated.View
          style={fillStyle}
          className={`h-full rounded-full ${fillBg}`}
        >
          <View className="mx-2 mt-0.5 h-1 rounded-full bg-white/30" />
        </Animated.View>
      </View>
    </View>
  );
}
