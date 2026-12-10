import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import React from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { FormField } from '../src/components/FormField';
import { LessonCard } from '../src/components/LessonCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { SecondaryButton } from '../src/components/SecondaryButton';
import { isFirebaseConfigured } from '../src/services/firebase';
import {
  requestNotificationPermission,
  scheduleTutorReminder,
} from '../src/services/notifications';
import { canAddBatch } from '../src/services/purchases';
import { useAppStore } from '../src/store/useAppStore';
import { COLORS } from '../src/theme/tokens';
import { onboardingSchema } from '../src/validation/schemas';

export default function SettingsScreen() {
  const router = useRouter();
  const profile = useAppStore((s) => s.profile);
  const batches = useAppStore((s) => s.batches);
  const isPro = useAppStore((s) => s.isPro);
  const simulateOffline = useAppStore((s) => s.simulateOffline);
  const syncQueue = useAppStore((s) => s.syncQueue);
  const lastSyncedAt = useAppStore((s) => s.lastSyncedAt);

  const updateProfile = useAppStore((s) => s.updateProfile);
  const setSimulateOffline = useAppStore((s) => s.setSimulateOffline);
  const flushSyncQueue = useAppStore((s) => s.flushSyncQueue);
  const loadDemoData = useAppStore((s) => s.loadDemoData);
  const resetAllData = useAppStore((s) => s.resetAllData);

  const { control, handleSubmit } = useForm({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      tutorName: profile.tutorName || '',
      instituteName: profile.instituteName || '',
      upiId: profile.upiId || '',
      phone: profile.phone || '',
    },
  });

  const onSaveProfile = handleSubmit((values) => {
    updateProfile(values);
    Alert.alert('Saved', 'Institute profile & UPI ID updated.');
  });

  const handleTestReminder = async () => {
    const perm = await requestNotificationPermission();
    if (!perm.granted) {
      Alert.alert(
        'Notifications Disabled',
        'Enable notification permission in device settings to receive batch and fee reminders.'
      );
      return;
    }
    const res = await scheduleTutorReminder({
      title: 'Overdue Fee Follow-Up',
      body: 'Check pending fees in CoachDesk and send WhatsApp reminders.',
      secondsFromNow: 5,
    });
    if (res.scheduled) {
      Alert.alert('Scheduled', 'Test reminder will fire in 5 seconds.');
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset All Local Data?',
      'This clears all batches, students, attendance, fees, and tests on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetAllData();
            router.replace('/onboarding');
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} keyboardAware>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <LessonCard className="gap-1">
          <Text className="mb-2 text-[17px] font-extrabold text-textPrimary">
            Institute & UPI profile
          </Text>
          <FormField control={control} name="tutorName" label="Tutor name *" />
          <FormField control={control} name="instituteName" label="Institute name *" />
          <FormField
            control={control}
            name="upiId"
            label="UPI ID (GPay / PhonePe / Paytm)"
            placeholder="name@okicici"
            autoCapitalize="none"
          />
          <FormField
            control={control}
            name="phone"
            label="Mobile number"
            keyboardType="phone-pad"
          />
          <PrimaryButton title="Save profile" onPress={onSaveProfile} compact />
        </LessonCard>

        <LessonCard className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text className="text-[17px] font-extrabold text-textPrimary">
              Batches ({batches.length})
            </Text>
            <Pressable
              onPress={() => {
                if (!canAddBatch({ batchesCount: batches.length, isPro })) {
                  router.push('/paywall?reason=batch_limit');
                  return;
                }
                router.push('/batch-form');
              }}
              accessibilityRole="button"
            >
              <Text className="text-[14px] font-extrabold text-secondaryPressed">
                + Add batch
              </Text>
            </Pressable>
          </View>
          {batches.map((b) => (
            <Pressable
              key={b.id}
              onPress={() => router.push(`/batch-form?batchId=${b.id}`)}
              accessibilityRole="button"
              className="min-h-[52px] flex-row items-center border-t-2 border-border py-2.5"
            >
              <View className="flex-1">
                <Text className="text-[15px] font-extrabold text-textPrimary">{b.name}</Text>
                <Text className="text-[13px] font-medium text-textSecondary">
                  {b.timing} • ₹{b.defaultFee}/{b.feeCycle} • Due Day {b.dueDay}
                </Text>
              </View>
              <Text className="text-[14px] font-extrabold text-secondaryPressed">Edit</Text>
            </Pressable>
          ))}
        </LessonCard>

        <LessonCard className="gap-2.5">
          <Text className="text-[17px] font-extrabold text-textPrimary">
            Offline sync & QA controls
          </Text>
          <Text className="text-[13px] font-medium text-textSecondary">
            Cloud Backend:{' '}
            {isFirebaseConfigured()
              ? 'Firebase Connected'
              : 'Local-First Mode (set EXPO_PUBLIC_FIREBASE_* to sync to Firestore)'}
          </Text>
          <Text className="text-[13px] font-medium text-textSecondary">
            Pending Offline Writes: {syncQueue.length}
            {lastSyncedAt
              ? ` • Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}`
              : ''}
          </Text>

          <View className="mt-1 flex-row items-center gap-3 border-t-2 border-border py-2.5">
            <View className="flex-1">
              <Text className="text-[15px] font-extrabold text-textPrimary">
                Simulate Airplane / Offline mode
              </Text>
              <Text className="text-[13px] font-medium text-textSecondary">
                Test basement attendance & fee logging without network
              </Text>
            </View>
            <Switch
              value={simulateOffline}
              onValueChange={setSimulateOffline}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
            />
          </View>

          <View className="gap-2.5">
            <SecondaryButton
              title="Flush sync queue now"
              compact
              onPress={async () => {
                const res = await flushSyncQueue();
                Alert.alert(
                  'Sync Result',
                  res.skipped
                    ? 'Currently offline — changes stay safely queued locally.'
                    : `Synced ${res.syncedCount} operation(s).`
                );
              }}
            />
            <SecondaryButton
              title="Send test reminder notification (5s)"
              compact
              onPress={handleTestReminder}
            />
            <SecondaryButton
              title={isPro ? 'Manage Pro plan' : 'Upgrade to Pro'}
              compact
              onPress={() => router.push('/paywall')}
            />
            <SecondaryButton
              title="Load sample coaching data"
              variant="subtle"
              compact
              onPress={() => {
                loadDemoData();
                Alert.alert('Loaded', 'Sample batches, students, fees, and test loaded.');
              }}
            />
            <PrimaryButton
              title="Reset app data"
              variant="danger"
              compact
              onPress={handleReset}
            />
          </View>
        </LessonCard>
      </ScrollView>
    </ScreenContainer>
  );
}
