import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ScrollView, Text, View } from 'react-native';
import { AnswerOption } from '../src/components/AnswerOption';
import { FormField } from '../src/components/FormField';
import { LessonCard } from '../src/components/LessonCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { useUpsertBatchMutation } from '../src/hooks/useInstituteData';
import { canAddBatch } from '../src/services/purchases';
import { useAppStore } from '../src/store/useAppStore';
import { batchSchema } from '../src/validation/schemas';

export default function BatchFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const batches = useAppStore((s) => s.batches);
  const isPro = useAppStore((s) => s.isPro);
  const upsertBatchMutation = useUpsertBatchMutation();

  const existing = batches.find((b) => b.id === params.batchId);
  const [feeCycle, setFeeCycle] = useState(existing?.feeCycle || 'monthly');

  const { control, handleSubmit, setValue } = useForm({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      name: existing?.name || '',
      subject: existing?.subject || '',
      timing: existing?.timing || '',
      feeCycle: existing?.feeCycle || 'monthly',
      defaultFee: existing ? String(existing.defaultFee) : '1500',
      dueDay: existing ? String(existing.dueDay) : '5',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!existing && !canAddBatch({ batchesCount: batches.length, isPro })) {
      router.replace('/paywall?reason=batch_limit');
      return;
    }
    await upsertBatchMutation.mutateAsync({
      ...existing,
      ...values,
    });
    router.back();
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
            name="name"
            label="Batch name *"
            placeholder="e.g. Class 10 Maths — 5 PM"
          />
          <FormField
            control={control}
            name="subject"
            label="Subject *"
            placeholder="e.g. Mathematics"
          />
          <FormField
            control={control}
            name="timing"
            label="Batch timing *"
            placeholder="e.g. Mon–Fri 5:00 PM"
          />

          <Text className="mb-2 text-[14px] font-bold text-textPrimary">Fee cycle *</Text>
          <View className="mb-3.5 flex-row gap-2.5">
            {[
              { key: 'monthly', label: 'Monthly' },
              { key: 'quarterly', label: 'Quarterly' },
            ].map((cycle) => (
              <View key={cycle.key} className="flex-1">
                <AnswerOption
                  label={cycle.label}
                  state={feeCycle === cycle.key ? 'selected' : 'default'}
                  onPress={() => {
                    setFeeCycle(cycle.key);
                    setValue('feeCycle', cycle.key);
                  }}
                />
              </View>
            ))}
          </View>

          <View className="flex-row gap-3">
            <View className="flex-1">
              <FormField
                control={control}
                name="defaultFee"
                label="Default fee (₹) *"
                placeholder="1500"
                keyboardType="numeric"
              />
            </View>
            <View className="flex-1">
              <FormField
                control={control}
                name="dueDay"
                label="Due day (1–28) *"
                placeholder="5"
                keyboardType="numeric"
              />
            </View>
          </View>

          <PrimaryButton
            title={existing ? 'Save batch changes' : 'Create batch'}
            onPress={onSubmit}
            loading={upsertBatchMutation.isPending}
          />
        </LessonCard>
      </ScrollView>
    </ScreenContainer>
  );
}
