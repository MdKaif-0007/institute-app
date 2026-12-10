import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import React from 'react';
import { useForm } from 'react-hook-form';
import { ScrollView, Text, View } from 'react-native';
import { AnswerOption } from '../src/components/AnswerOption';
import { FormField } from '../src/components/FormField';
import { LessonCard } from '../src/components/LessonCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { useCreateTestMutation } from '../src/hooks/useInstituteData';
import { useAppStore } from '../src/store/useAppStore';
import { getTodayISO } from '../src/utils/formatters';
import { testSchema } from '../src/validation/schemas';

export default function TestFormScreen() {
  const router = useRouter();
  const batches = useAppStore((s) => s.batches);
  const createTestMutation = useCreateTestMutation();

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(testSchema),
    defaultValues: {
      title: '',
      subject: batches[0]?.subject || '',
      batchId: batches[0]?.id || '',
      date: getTodayISO(),
      questionCount: '25',
      totalMarks: '50',
      answerKey: '',
    },
  });

  const selectedBatchId = watch('batchId');

  const onSubmit = handleSubmit(async (values) => {
    const created = await createTestMutation.mutateAsync(values);
    router.replace(`/test-scores?testId=${created.id}`);
  });

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} keyboardAware>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <LessonCard>
          <FormField
            control={control}
            name="title"
            label="Test title *"
            placeholder="e.g. Trigonometry Weekly MCQ"
          />
          <FormField
            control={control}
            name="subject"
            label="Subject *"
            placeholder="e.g. Mathematics"
          />

          <Text className="mb-2 text-[14px] font-bold text-textPrimary">Batch *</Text>
          <View className="mb-3.5 gap-2">
            {batches.map((b) => (
              <AnswerOption
                key={b.id}
                label={b.name}
                subtitle={b.timing}
                state={selectedBatchId === b.id ? 'selected' : 'default'}
                onPress={() => {
                  setValue('batchId', b.id, { shouldValidate: true });
                  setValue('subject', b.subject);
                }}
              />
            ))}
          </View>
          {errors.batchId ? (
            <Text className="mb-3 text-[12px] font-bold text-dangerPressed">
              {errors.batchId.message}
            </Text>
          ) : null}

          <View className="flex-row gap-3">
            <View className="flex-1">
              <FormField
                control={control}
                name="questionCount"
                label="Questions *"
                placeholder="25"
                keyboardType="numeric"
              />
            </View>
            <View className="flex-1">
              <FormField
                control={control}
                name="totalMarks"
                label="Total marks *"
                placeholder="50"
                keyboardType="numeric"
              />
            </View>
          </View>

          <FormField
            control={control}
            name="date"
            label="Test date *"
            placeholder="YYYY-MM-DD"
          />

          <FormField
            control={control}
            name="answerKey"
            label="Answer key (optional)"
            placeholder="e.g. 1A 2C 3B 4D 5A..."
            multiline
            helperText="Keep quick MCQ reference notes for grading in class"
          />

          <PrimaryButton
            title="Create test & enter scores"
            onPress={onSubmit}
            loading={createTestMutation.isPending}
          />
        </LessonCard>
      </ScrollView>
    </ScreenContainer>
  );
}
