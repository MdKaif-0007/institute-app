import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { AnswerOption } from '../src/components/AnswerOption';
import { FormField } from '../src/components/FormField';
import { LessonCard } from '../src/components/LessonCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ProgressBar } from '../src/components/ProgressBar';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { SecondaryButton } from '../src/components/SecondaryButton';
import { requestNotificationPermission } from '../src/services/notifications';
import { useAppStore } from '../src/store/useAppStore';
import { COLORS } from '../src/theme/tokens';
import { generateId } from '../src/utils/formatters';
import { batchSchema, onboardingSchema } from '../src/validation/schemas';

export default function OnboardingScreen() {
  const router = useRouter();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const loadDemoData = useAppStore((s) => s.loadDemoData);

  const [step, setStep] = useState(1);
  const [profileData, setProfileData] = useState(null);
  const [draftBatches, setDraftBatches] = useState([]);
  const [feeCycle, setFeeCycle] = useState('monthly');

  const profileForm = useForm({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      tutorName: '',
      instituteName: '',
      upiId: '',
      phone: '',
    },
  });

  const batchForm = useForm({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      name: '',
      subject: '',
      timing: '',
      feeCycle: 'monthly',
      defaultFee: '1500',
      dueDay: '5',
    },
  });

  const handleProfileNext = profileForm.handleSubmit((values) => {
    setProfileData(values);
    setStep(2);
  });

  const handleAddBatchToList = batchForm.handleSubmit((values) => {
    const newBatch = { ...values, id: generateId('batch') };
    setDraftBatches((prev) => [...prev, newBatch]);
    batchForm.reset({
      name: '',
      subject: '',
      timing: '',
      feeCycle,
      defaultFee: String(values.defaultFee),
      dueDay: String(values.dueDay),
    });
  });

  const finishSetup = async (batchesToSave) => {
    completeOnboarding({
      profile: profileData,
      initialBatches: batchesToSave,
    });
    await requestNotificationPermission();
    router.replace('/(tabs)');
  };

  const handleCompleteOnboarding = async () => {
    if (draftBatches.length > 0) {
      await finishSetup(draftBatches);
      return;
    }

    const valid = await batchForm.trigger();
    if (!valid) {
      Alert.alert('Add at least 1 batch', 'Enter your first batch details to continue.');
      return;
    }
    const values = batchForm.getValues();
    const parsed = batchSchema.parse(values);
    await finishSetup([{ ...parsed, id: generateId('batch') }]);
  };

  const handleLoadDemo = () => {
    loadDemoData();
    router.replace('/(tabs)');
  };

  return (
    <ScreenContainer
      edges={['top', 'bottom', 'left', 'right']}
      showOfflineBanner={false}
      keyboardAware
    >
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <ProgressBar
          progress={step === 1 ? 0.5 : 1}
          label="Quick setup"
          valueText={`Step ${step} of 2`}
          color="primary"
          className="mb-5"
        />

        <View className="mb-5">
          <Text className="text-[26px] font-extrabold leading-8 text-textPrimary">
            {step === 1 ? 'Welcome! Tell us about your coaching' : 'Create your first batch'}
          </Text>
          <Text className="mt-1.5 text-[15px] font-medium leading-6 text-textSecondary">
            {step === 1
              ? 'Track attendance in 2 taps, collect UPI fees, and share MCQ scorecards.'
              : 'Set your batch timing and fee rule. You can adjust everything later.'}
          </Text>
        </View>

        {step === 1 ? (
          <LessonCard>
            <FormField
              control={profileForm.control}
              name="tutorName"
              label="Your name *"
              placeholder="e.g. Rajesh Sharma"
            />
            <FormField
              control={profileForm.control}
              name="instituteName"
              label="Institute or tuition name *"
              placeholder="e.g. Apex Maths Classes"
            />
            <FormField
              control={profileForm.control}
              name="upiId"
              label="UPI ID (for parent fee collection)"
              placeholder="e.g. rajesh@okicici"
              autoCapitalize="none"
              helperText="Optional — generates instant UPI QR codes & payment links"
            />
            <FormField
              control={profileForm.control}
              name="phone"
              label="Your mobile number"
              placeholder="10-digit mobile number"
              keyboardType="phone-pad"
            />

            <PrimaryButton
              title="Continue to batch setup"
              onPress={handleProfileNext}
              icon={<Ionicons name="arrow-forward" size={18} color="#FFF" />}
              className="mt-1"
            />

            <Pressable
              onPress={handleLoadDemo}
              accessibilityRole="button"
              className="mt-4 min-h-[44px] items-center justify-center"
            >
              <Text className="text-[14px] font-extrabold text-secondaryPressed">
                Explore with sample coaching data instead →
              </Text>
            </Pressable>
          </LessonCard>
        ) : (
          <LessonCard>
            {draftBatches.length > 0 ? (
              <View className="mb-4 gap-2 rounded-xl border-2 border-primary/30 bg-primaryTint p-3">
                <Text className="text-[13px] font-extrabold text-primaryPressed">
                  Ready to launch ({draftBatches.length} batch{draftBatches.length > 1 ? 'es' : ''})
                </Text>
                {draftBatches.map((b) => (
                  <View
                    key={b.id}
                    className="flex-row items-center justify-between rounded-xl border border-border bg-white p-3"
                  >
                    <View className="flex-1">
                      <Text className="text-[15px] font-bold text-textPrimary">{b.name}</Text>
                      <Text className="text-[13px] font-medium text-textSecondary">
                        {b.subject} • {b.timing} • ₹{b.defaultFee}/{b.feeCycle}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() =>
                        setDraftBatches((prev) => prev.filter((item) => item.id !== b.id))
                      }
                      accessibilityLabel={`Remove ${b.name}`}
                      className="p-2"
                    >
                      <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}

            <FormField
              control={batchForm.control}
              name="name"
              label="Batch name *"
              placeholder="e.g. Class 10 Maths — 5 PM"
            />
            <FormField
              control={batchForm.control}
              name="subject"
              label="Subject *"
              placeholder="e.g. Mathematics"
            />
            <FormField
              control={batchForm.control}
              name="timing"
              label="Class timing *"
              placeholder="e.g. Mon–Fri 5:00 PM"
            />

            <Text className="mb-2 text-[14px] font-bold text-textPrimary">
              Fee billing cycle *
            </Text>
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
                      batchForm.setValue('feeCycle', cycle.key);
                    }}
                  />
                </View>
              ))}
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1">
                <FormField
                  control={batchForm.control}
                  name="defaultFee"
                  label="Default fee (₹) *"
                  placeholder="1500"
                  keyboardType="numeric"
                />
              </View>
              <View className="flex-1">
                <FormField
                  control={batchForm.control}
                  name="dueDay"
                  label="Due day (1–28) *"
                  placeholder="5"
                  keyboardType="numeric"
                />
              </View>
            </View>

            {draftBatches.length < 2 ? (
              <SecondaryButton
                title="+ Add batch & add another"
                onPress={handleAddBatchToList}
                className="mb-3"
              />
            ) : null}

            <PrimaryButton
              title="Finish & open dashboard"
              onPress={handleCompleteOnboarding}
              icon={<Ionicons name="checkmark-circle" size={20} color="#FFF" />}
            />

            <Pressable
              onPress={() => setStep(1)}
              accessibilityRole="button"
              className="mt-4 min-h-[44px] items-center justify-center"
            >
              <Text className="text-[14px] font-bold text-secondaryPressed">
                ← Back to tutor profile
              </Text>
            </Pressable>
          </LessonCard>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
