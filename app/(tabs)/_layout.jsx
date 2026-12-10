import Ionicons from '@expo/vector-icons/Ionicons';
import { NativeTabs } from 'expo-router/native-tabs';
import React from 'react';
import { COLORS } from '../../src/theme/tokens';

export default function TabsLayout() {
  return (
    <NativeTabs
      backgroundColor={COLORS.background}
      tintColor={COLORS.primary}
      iconColor={{
        default: COLORS.textSecondary,
        selected: COLORS.primaryPressed,
      }}
      indicatorColor={COLORS.primaryTint}
      labelVisibilityMode="labeled"
      labelStyle={{
        default: {
          color: COLORS.textSecondary,
          fontSize: 11,
          fontWeight: '700',
        },
        selected: {
          color: COLORS.primaryPressed,
          fontSize: 11,
          fontWeight: '800',
        },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon
          src={{
            default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="home-outline" />,
            selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="home" />,
          }}
        />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="students">
        <NativeTabs.Trigger.Icon
          src={{
            default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="people-outline" />,
            selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="people" />,
          }}
        />
        <NativeTabs.Trigger.Label>Students</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="attendance">
        <NativeTabs.Trigger.Icon
          src={{
            default: (
              <NativeTabs.Trigger.VectorIcon
                family={Ionicons}
                name="checkmark-done-circle-outline"
              />
            ),
            selected: (
              <NativeTabs.Trigger.VectorIcon
                family={Ionicons}
                name="checkmark-done-circle"
              />
            ),
          }}
        />
        <NativeTabs.Trigger.Label>Attendance</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="fees">
        <NativeTabs.Trigger.Icon
          src={{
            default: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="wallet-outline" />,
            selected: <NativeTabs.Trigger.VectorIcon family={Ionicons} name="wallet" />,
          }}
        />
        <NativeTabs.Trigger.Label>Fees</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="tests">
        <NativeTabs.Trigger.Icon
          src={{
            default: (
              <NativeTabs.Trigger.VectorIcon family={Ionicons} name="document-text-outline" />
            ),
            selected: (
              <NativeTabs.Trigger.VectorIcon family={Ionicons} name="document-text" />
            ),
          }}
        />
        <NativeTabs.Trigger.Label>Tests</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
