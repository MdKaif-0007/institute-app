import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Badge, RewardBadge } from '../../src/components/Badge';
import { LessonCard } from '../../src/components/LessonCard';
import { ProgressBar } from '../../src/components/ProgressBar';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { useDashboardSummaryQuery } from '../../src/hooks/useInstituteData';
import { canAddBatch, canAddStudent, FREE_TIER_LIMITS } from '../../src/services/purchases';
import { useAppStore } from '../../src/store/useAppStore';
import { COLORS } from '../../src/theme/tokens';
import { formatINR, formatMonthLabel, getTodayISO } from '../../src/utils/formatters';

export default function DashboardScreen() {
  const router = useRouter();
  const profile = useAppStore((s) => s.profile);
  const batches = useAppStore((s) => s.batches);
  const students = useAppStore((s) => s.students);
  const attendanceLogs = useAppStore((s) => s.attendanceLogs);
  const isPro = useAppStore((s) => s.isPro);

  const { data: summary } = useDashboardSummaryQuery();
  const todayISO = getTodayISO();

  const collected = summary?.collectedThisMonth || 0;
  const pending = summary?.pendingThisMonth || 0;
  const expectedTotal = collected + pending;
  const feeProgress = expectedTotal > 0 ? collected / expectedTotal : 0;

  const markedToday = summary?.attendanceMarkedToday || 0;
  const attendanceProgress = batches.length > 0 ? markedToday / batches.length : 0;

  const handleAddStudent = () => {
    if (!canAddStudent({ studentsCount: students.length, isPro })) {
      router.push('/paywall?reason=student_limit');
      return;
    }
    router.push('/student-form');
  };

  const handleAddBatch = () => {
    if (!canAddBatch({ batchesCount: batches.length, isPro })) {
      router.push('/paywall?reason=batch_limit');
      return;
    }
    router.push('/batch-form');
  };

  return (
    <ScreenContainer safeAreaClassName="bg-primaryTint">
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {/* Compact Top Status Area */}
        <View className="w-full flex-row items-center justify-between gap-3 border-b-2 border-primary/25 bg-primaryTint px-5 py-4">
          <View className="flex-1 flex-row items-center gap-3">
            <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-2xl  bg-white p-0">
              <Image
                source={require('../../assets/logo.png')}
                resizeMode="contain"
                accessibilityLabel="Institute logo"
                className="h-full w-full rounded-2xl"
              />
            </View>
            <View className="flex-1">
              <Text className="text-[13px] font-bold text-textSecondary">
                {profile.tutorName ? `Hi, ${profile.tutorName}` : 'Tutor Dashboard'}
              </Text>
              <Text
                className="text-[22px] font-extrabold leading-7 text-textPrimary"
                numberOfLines={1}
              >
                {profile.instituteName || 'My Coaching'}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => router.push('/paywall')}
              accessibilityRole="button"
              accessibilityLabel={isPro ? 'CoachDesk Pro active' : 'Free plan, tap to upgrade'}
            >
              {isPro ? (
                <RewardBadge icon="star" count="PRO" tone="reward" />
              ) : (
                <RewardBadge
                  icon="people"
                  count={`${students.length}/${FREE_TIER_LIMITS.maxStudents}`}
                  tone="secondary"
                />
              )}
            </Pressable>
            <Pressable
              onPress={() => router.push('/settings')}
              className="h-[46px] w-[46px] items-center justify-center rounded-2xl border-2 border-b-4 border-border bg-white active:opacity-80"
              accessibilityRole="button"
              accessibilityLabel="Institute settings"
            >
              <Ionicons name="settings-outline" size={22} color={COLORS.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Daily & Monthly Progress Card */}
        <View className="px-5 pt-5">
          <LessonCard className="mb-5 gap-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-[17px] font-extrabold text-textPrimary">
                  {formatMonthLabel(summary?.monthKey)} Goals
                </Text>
                <Text className="text-[13px] font-medium text-textSecondary">
                  {summary?.overdueCount
                    ? `${summary.overdueCount} student fee${summary.overdueCount > 1 ? 's' : ''} overdue`
                    : 'All caught up on overdue fees!'}
                </Text>
              </View>
              <RewardBadge
                icon="flame"
                count={`${markedToday}/${batches.length}`}
                label="today"
                tone={markedToday === batches.length && batches.length > 0 ? 'primary' : 'reward'}
              />
            </View>

            <ProgressBar
              progress={feeProgress}
              label="Fee collection"
              valueText={`${formatINR(collected)} / ${formatINR(expectedTotal)}`}
              color="primary"
            />

            <ProgressBar
              progress={attendanceProgress}
              label="Today's attendance"
              valueText={`${markedToday} of ${batches.length} batches`}
              color="secondary"
            />
          </LessonCard>

          {/* Quick Actions Grid */}
          <Text className="mb-3 text-[20px] font-extrabold text-textPrimary">
            Quick actions
          </Text>
          <View className="mb-5 flex-row flex-wrap gap-3">
            <LessonCard
              onPress={() => router.push('/(tabs)/attendance')}
              accessibilityLabel="Take 2-tap daily attendance"
              className="w-[48%]"
            >
              <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-xl bg-primaryTint">
                <Ionicons name="checkmark-done" size={22} color={COLORS.primaryPressed} />
              </View>
              <Text className="text-[15px] font-extrabold text-textPrimary">
                2-Tap Attendance
              </Text>
              <Text className="mt-0.5 text-[12px] font-semibold text-textSecondary">
                {markedToday}/{batches.length} marked today
              </Text>
            </LessonCard>

            <LessonCard
              onPress={handleAddStudent}
              accessibilityLabel="Add a new student"
              className="w-[48%]"
            >
              <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-xl bg-secondaryTint">
                <Ionicons name="person-add" size={21} color={COLORS.secondaryPressed} />
              </View>
              <Text className="text-[15px] font-extrabold text-textPrimary">
                Add Student
              </Text>
              <Text className="mt-0.5 text-[12px] font-semibold text-textSecondary">
                {isPro
                  ? `${students.length} enrolled`
                  : `${students.length}/${FREE_TIER_LIMITS.maxStudents} free`}
              </Text>
            </LessonCard>

            <LessonCard
              onPress={() => router.push('/(tabs)/fees')}
              accessibilityLabel="Open fee reminders and ledger"
              className="w-[48%]"
            >
              <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-xl bg-rewardTint">
                <Ionicons name="logo-whatsapp" size={21} color={COLORS.warningPressed} />
              </View>
              <Text className="text-[15px] font-extrabold text-textPrimary">
                Fee Reminders
              </Text>
              <Text className="mt-0.5 text-[12px] font-semibold text-textSecondary">
                {formatINR(pending)} pending
              </Text>
            </LessonCard>

            <LessonCard
              onPress={() => router.push('/test-form')}
              accessibilityLabel="Create new MCQ test"
              className="w-[48%]"
            >
              <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-xl bg-purpleTint">
                <Ionicons name="clipboard" size={21} color={COLORS.purplePressed} />
              </View>
              <Text className="text-[15px] font-extrabold text-textPrimary">
                New MCQ Test
              </Text>
              <Text className="mt-0.5 text-[12px] font-semibold text-textSecondary">
                {summary?.totalTests || 0} created
              </Text>
            </LessonCard>
          </View>

          {/* Teaching Path / Batches */}
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-[20px] font-extrabold text-textPrimary">
              Your batches ({batches.length})
            </Text>
            <Pressable
              onPress={handleAddBatch}
              accessibilityRole="button"
              className="flex-row items-center gap-1 rounded-full border-2 border-secondary/30 bg-secondaryTint px-3 py-1.5"
            >
              <Ionicons name="add" size={17} color={COLORS.secondaryPressed} />
              <Text className="text-[13px] font-extrabold text-secondaryPressed">
                Add batch
              </Text>
            </Pressable>
          </View>

          <View className="gap-3">
            {batches.map((batch) => {
              const count = students.filter((s) => s.batchId === batch.id).length;
              const isMarked = Boolean(attendanceLogs[`${todayISO}_${batch.id}`]);
              return (
                <LessonCard
                  key={batch.id}
                  onPress={() => router.push(`/(tabs)/attendance?batchId=${batch.id}`)}
                  accessibilityLabel={`Open attendance for ${batch.name}`}
                >
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1">
                      <Text className="text-[17px] font-extrabold text-textPrimary">
                        {batch.name}
                      </Text>
                      <Text className="mt-0.5 text-[13px] font-medium text-textSecondary">
                        {batch.timing} • {count} student{count === 1 ? '' : 's'} •{' '}
                        {formatINR(batch.defaultFee)}/{batch.feeCycle}
                      </Text>
                    </View>
                    <Badge
                      label={isMarked ? 'Done today' : 'Mark now'}
                      variant={isMarked ? 'present' : 'info'}
                    />
                  </View>
                </LessonCard>
              );
            })}
          </View>

          {!isPro ? (
            <LessonCard
              tone="purple"
              onPress={() => router.push('/paywall')}
              accessibilityLabel="Upgrade to CoachDesk Pro"
              className="mt-5"
            >
              <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-white/80">
                  <Ionicons name="sparkles" size={22} color={COLORS.purplePressed} />
                </View>
                <View className="flex-1">
                  <Text className="text-[16px] font-extrabold text-textPrimary">
                    Unlock CoachDesk Pro
                  </Text>
                  <Text className="text-[13px] font-medium text-textSecondary">
                    Unlimited students & batches, PDF receipts & scorecards.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.purplePressed} />
              </View>
            </LessonCard>
          ) : null}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
