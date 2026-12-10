import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Badge, RewardBadge } from '../../src/components/Badge';
import { BatchSelector } from '../../src/components/BatchSelector';
import { LessonCard } from '../../src/components/LessonCard';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { ProgressBar } from '../../src/components/ProgressBar';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { useStudentsRosterQuery } from '../../src/hooks/useInstituteData';
import { canAddStudent, FREE_TIER_LIMITS } from '../../src/services/purchases';
import { useAppStore } from '../../src/store/useAppStore';
import { COLORS } from '../../src/theme/tokens';
import { formatDisplayDate, formatINR } from '../../src/utils/formatters';

export default function StudentsScreen() {
  const router = useRouter();
  const batches = useAppStore((s) => s.batches);
  const allStudents = useAppStore((s) => s.students);
  const isPro = useAppStore((s) => s.isPro);

  const [search, setSearch] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('all');

  const { data: students = [] } = useStudentsRosterQuery({
    search,
    batchId: selectedBatchId,
  });

  const handleAddStudent = () => {
    if (!canAddStudent({ studentsCount: allStudents.length, isPro })) {
      router.push('/paywall?reason=student_limit');
      return;
    }
    router.push('/student-form');
  };

  return (
    <ScreenContainer>
      <View className="border-b-2 border-border bg-white px-5 pb-3 pt-3">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-[26px] font-extrabold text-textPrimary">
            Students ({allStudents.length})
          </Text>
          {!isPro ? (
            <Pressable
              onPress={() => router.push('/paywall')}
              accessibilityRole="button"
              accessibilityLabel="View free plan student limit"
            >
              <Badge
                label={`${allStudents.length}/${FREE_TIER_LIMITS.maxStudents} Free`}
                variant={
                  allStudents.length >= FREE_TIER_LIMITS.maxStudents ? 'overdue' : 'info'
                }
              />
            </Pressable>
          ) : (
            <RewardBadge icon="star" count="Pro" label="Unlimited" tone="reward" />
          )}
        </View>

        {!isPro ? (
          <ProgressBar
            progress={allStudents.length / FREE_TIER_LIMITS.maxStudents}
            color={allStudents.length >= FREE_TIER_LIMITS.maxStudents ? 'danger' : 'secondary'}
            heightClass="h-2.5"
            className="mb-3"
          />
        ) : null}

        <View className="mb-2 min-h-[48px] flex-row items-center gap-2 rounded-2xl border-2 border-border bg-surface px-3.5">
          <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search student or parent phone..."
            placeholderTextColor={COLORS.textDisabled}
            accessibilityLabel="Search students by name or parent phone"
            className="flex-1 py-2 text-[15px] font-medium text-textPrimary"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <BatchSelector
          batches={batches}
          selectedBatchId={selectedBatchId}
          onSelect={setSelectedBatchId}
        />
      </View>

      <FlatList
        data={students}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 96, gap: 12 }}
        ListEmptyComponent={
          <LessonCard tone="soft" className="items-center py-10">
            <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-secondaryTint">
              <Ionicons name="people" size={28} color={COLORS.secondaryPressed} />
            </View>
            <Text className="text-[17px] font-extrabold text-textPrimary">
              {allStudents.length === 0 ? 'No students enrolled yet' : 'No matching students'}
            </Text>
            <Text className="mt-1 text-center text-[14px] font-medium text-textSecondary">
              Tap "Add student" below to build your batch roster.
            </Text>
          </LessonCard>
        }
        renderItem={({ item }) => (
          <LessonCard className="p-0 overflow-hidden">
            <Pressable
              onPress={() => router.push(`/student-form?studentId=${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${item.name}`}
              className="flex-row items-start gap-2.5 p-4"
            >
              <View className="flex-1">
                <Text className="text-[17px] font-extrabold text-textPrimary">
                  {item.name}
                </Text>
                <Text className="mt-0.5 text-[13px] font-medium text-textSecondary">
                  {item.batchName} • Joined {formatDisplayDate(item.joiningDate)}
                </Text>
                <Text className="mt-1 text-[13px] font-bold text-textPrimary">
                  Parent WA: +91 {item.parentPhone} • {formatINR(item.monthlyFee)}/mo
                </Text>
              </View>
              <Badge label={item.feeStatus.toUpperCase()} variant={item.feeStatus} />
            </Pressable>

            <View className="flex-row border-t-2 border-border bg-surface">
              <Pressable
                onPress={() => router.push(`/student-form?studentId=${item.id}`)}
                accessibilityRole="button"
                className="min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5 border-r border-border"
              >
                <Ionicons name="create-outline" size={17} color={COLORS.secondaryPressed} />
                <Text className="text-[13px] font-extrabold text-secondaryPressed">Edit</Text>
              </Pressable>

              <Pressable
                onPress={() => router.push(`/receipt-modal?studentId=${item.id}`)}
                accessibilityRole="button"
                className="min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5"
              >
                <Ionicons name="wallet-outline" size={17} color={COLORS.primaryPressed} />
                <Text className="text-[13px] font-extrabold text-primaryPressed">
                  {item.feeStatus === 'paid' ? 'Receipt' : 'Collect / Remind'}
                </Text>
              </Pressable>
            </View>
          </LessonCard>
        )}
      />

      <View className="border-t-2 border-border bg-white px-5 py-3.5">
        <PrimaryButton
          title="+ Add student"
          onPress={handleAddStudent}
          icon={<Ionicons name="person-add" size={18} color="#FFF" />}
        />
      </View>
    </ScreenContainer>
  );
}
