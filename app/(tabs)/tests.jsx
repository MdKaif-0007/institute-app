import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { Badge } from '../../src/components/Badge';
import { LessonCard } from '../../src/components/LessonCard';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { ProgressBar } from '../../src/components/ProgressBar';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { useAppStore } from '../../src/store/useAppStore';
import { COLORS } from '../../src/theme/tokens';
import { formatDisplayDate } from '../../src/utils/formatters';

export default function TestsScreen() {
  const router = useRouter();
  const tests = useAppStore((s) => s.tests);
  const batches = useAppStore((s) => s.batches);
  const students = useAppStore((s) => s.students);
  const testScores = useAppStore((s) => s.testScores);

  const batchMap = Object.fromEntries(batches.map((b) => [b.id, b]));

  return (
    <ScreenContainer>
      <View className="border-b-2 border-border bg-white px-5 pb-3 pt-3">
        <Text className="text-[26px] font-extrabold text-textPrimary">MCQ Tests</Text>
        <Text className="mt-0.5 text-[13px] font-medium text-textSecondary">
          Grade tests quickly and share PDF or WhatsApp scorecards.
        </Text>
      </View>

      <FlatList
        data={tests}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 96 }}
        ListEmptyComponent={
          <LessonCard tone="soft" className="items-center py-10">
            <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-purpleTint">
              <Ionicons name="document-text" size={28} color={COLORS.purplePressed} />
            </View>
            <Text className="text-[17px] font-extrabold text-textPrimary">
              No tests created yet
            </Text>
            <Text className="mt-1 text-center text-[14px] font-medium text-textSecondary">
              Tap "Create MCQ test" below to grade a batch quiz.
            </Text>
          </LessonCard>
        }
        renderItem={({ item }) => {
          const batch = batchMap[item.batchId];
          const batchStudentsCount = students.filter((s) => s.batchId === item.batchId).length;
          const scores = testScores[item.id] || {};
          const gradedCount = Object.keys(scores).length;
          const progress = batchStudentsCount > 0 ? gradedCount / batchStudentsCount : 0;

          return (
            <LessonCard
              onPress={() => router.push(`/test-scores?testId=${item.id}`)}
              accessibilityLabel={`Open scores for ${item.title}`}
              className="gap-3"
            >
              <View className="flex-row items-start gap-2">
                <View className="flex-1">
                  <Text className="text-[17px] font-extrabold text-textPrimary">
                    {item.title}
                  </Text>
                  <Text className="mt-0.5 text-[13px] font-medium text-textSecondary">
                    {item.subject} • {batch?.name || 'Batch'} • {formatDisplayDate(item.date)}
                  </Text>
                </View>
                <Badge
                  label={`${gradedCount}/${batchStudentsCount} Graded`}
                  variant={gradedCount > 0 && gradedCount >= batchStudentsCount ? 'paid' : 'purple'}
                />
              </View>

              <ProgressBar
                progress={progress}
                color={progress >= 1 ? 'primary' : 'purple'}
                heightClass="h-2.5"
              />

              <View className="flex-row items-center justify-between pt-0.5">
                <Text className="text-[12px] font-bold text-textSecondary">
                  {item.questionCount} MCQs • {item.totalMarks} Marks
                </Text>
                <Text className="text-[13px] font-extrabold text-secondaryPressed">
                  Enter scores & share →
                </Text>
              </View>
            </LessonCard>
          );
        }}
      />

      <View className="border-t-2 border-border bg-white px-5 py-3.5">
        <PrimaryButton
          title="+ Create MCQ test"
          variant="primary"
          onPress={() => router.push('/test-form')}
          icon={<Ionicons name="add-circle" size={20} color="#FFF" />}
        />
      </View>
    </ScreenContainer>
  );
}
