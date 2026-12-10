import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { COLORS } from '../theme/tokens';

export function OfflineBanner() {
  const isOnline = useAppStore((s) => s.isOnline);
  const simulateOffline = useAppStore((s) => s.simulateOffline);
  const syncQueue = useAppStore((s) => s.syncQueue);
  const isSyncing = useAppStore((s) => s.isSyncing);
  const flushSyncQueue = useAppStore((s) => s.flushSyncQueue);

  const effectiveOnline = isOnline && !simulateOffline;
  const pendingCount = syncQueue.length;

  if (effectiveOnline && pendingCount === 0 && !isSyncing) {
    return null;
  }

  return (
    <View
      accessibilityRole="alert"
      className={`flex-row items-center justify-between border-b-2 px-4 py-2.5 ${
        effectiveOnline
          ? 'border-secondary/30 bg-secondaryTint'
          : 'border-warning/40 bg-warningTint'
      }`}
    >
      <View className="flex-1 flex-row items-center gap-2">
        <Ionicons
          name={effectiveOnline ? 'cloud-upload' : 'cloud-offline'}
          size={18}
          color={effectiveOnline ? COLORS.secondaryPressed : COLORS.warningPressed}
        />
        <Text
          className={`flex-1 text-[12px] font-bold ${
            effectiveOnline ? 'text-secondaryPressed' : 'text-warningPressed'
          }`}
        >
          {!effectiveOnline
            ? `Offline mode${simulateOffline ? ' (simulated)' : ''} • ${pendingCount} change${pendingCount === 1 ? '' : 's'} saved locally`
            : isSyncing
            ? `Syncing ${pendingCount} offline change${pendingCount === 1 ? '' : 's'}...`
            : `${pendingCount} change${pendingCount === 1 ? '' : 's'} waiting to sync`}
        </Text>
      </View>

      {effectiveOnline && pendingCount > 0 && !isSyncing ? (
        <Pressable
          onPress={() => flushSyncQueue()}
          accessibilityRole="button"
          accessibilityLabel="Sync offline changes now"
          className="rounded-full border-b-2 border-secondaryPressed bg-secondary px-3 py-1.5"
        >
          <Text className="text-[12px] font-extrabold text-white">Sync</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
