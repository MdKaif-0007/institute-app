import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { useForm } from 'react-hook-form';
import { Alert, ScrollView, Text, View } from 'react-native';
import { AnswerOption } from '../src/components/AnswerOption';
import { FormField } from '../src/components/FormField';
import { LessonCard } from '../src/components/LessonCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ScreenContainer } from '../src/components/ScreenContainer';
import {
  useInvalidateInstituteQueries,
  useUpsertStudentMutation,
} from '../src/hooks/useInstituteData';
import { canAddStudent } from '../src/services/purchases';
import { useAppStore } from '../src/store/useAppStore';
import { getTodayISO } from '../src/utils/formatters';
import { studentSchema } from '../src/validation/schemas';

export default function StudentFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const batches = useAppStore((s) => s.batches);
  const students = useAppStore((s) => s.students);
  const isPro = useAppStore((s) => s.isPro);
  const deleteStudent = useAppStore((s) => s.deleteStudent);
  const invalidateAll = useInvalidateInstituteQueries();
  const upsertStudentMutation = useUpsertStudentMutation();

  const existing = students.find((s) => s.id === params.studentId);
  const defaultBatch = existing
    ? batches.find((b) => b.id === existing.batchId)
    : batches[0];

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      name: existing?.name || '',
      parentPhone: existing?.parentPhone || '',
      batchId: existing?.batchId || batches[0]?.id || '',
      joiningDate: existing?.joiningDate || getTodayISO(),
      monthlyFee: existing
        ? String(existing.monthlyFee)
        : String(defaultBatch?.defaultFee || 1500),
    },
  });

  const selectedBatchId = watch('batchId');

  const handleSelectBatch = (batch) => {
    setValue('batchId', batch.id, { shouldValidate: true });
    if (!existing) {
      setValue('monthlyFee', String(batch.defaultFee), { shouldValidate: true });
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!existing && !canAddStudent({ studentsCount: students.length, isPro })) {
      router.replace('/paywall?reason=student_limit');
      return;
    }
    await upsertStudentMutation.mutateAsync({
      ...existing,
      ...values,
    });
    router.back();
  });

  const handleDelete = () => {
    if (!existing) return;
    Alert.alert('Remove Student', `Remove ${existing.name} from the roster?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          deleteStudent(existing.id);
          invalidateAll();
          router.back();
        },
      },
    ]);
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} keyboardAware>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <LessonCard>
          <FormField
            control={control}
            name="name"
            label="Student full name *"
            placeholder="e.g. Aarav Sharma"
          />

          <FormField
            control={control}
            name="parentPhone"
            label="Parent WhatsApp number *"
            placeholder="10-digit mobile number"
            keyboardType="phone-pad"
            helperText="Used for 1-tap WhatsApp fee reminders, absence alerts & scorecards"
          />

          <Text className="mb-2 text-[14px] font-bold text-textPrimary">
            Select batch *
          </Text>
          <View className="mb-3.5 gap-2">
            {batches.map((b) => (
              <AnswerOption
                key={b.id}
                label={b.name}
                subtitle={`${b.timing} • ₹${b.defaultFee}/${b.feeCycle}`}
                state={selectedBatchId === b.id ? 'selected' : 'default'}
                onPress={() => handleSelectBatch(b)}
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
                name="monthlyFee"
                label="Monthly fee (₹) *"
                placeholder="1500"
                keyboardType="numeric"
              />
            </View>
            <View className="flex-1">
              <FormField
                control={control}
                name="joiningDate"
                label="Joining date *"
                placeholder="YYYY-MM-DD"
              />
            </View>
          </View>

          <PrimaryButton
            title={existing ? 'Save student changes' : 'Enroll student'}
            onPress={onSubmit}
            loading={upsertStudentMutation.isPending}
          />

          {existing ? (
            <PrimaryButton
              title="Remove student"
              variant="danger"
              onPress={handleDelete}
              className="mt-3"
            />
          ) : null}
        </LessonCard>
      </ScrollView>
    </ScreenContainer>
  );
}
