import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { AnswerOption } from '../src/components/AnswerOption';
import { Badge } from '../src/components/Badge';
import { FeedbackPanel } from '../src/components/FeedbackPanel';
import { LessonCard } from '../src/components/LessonCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { SecondaryButton } from '../src/components/SecondaryButton';
import { ANALYTICS_EVENTS, logEvent } from '../src/services/analytics';
import {
  FALLBACK_PLANS,
  FREE_TIER_LIMITS,
  fetchProOfferings,
  isRevenueCatConfigured,
  purchaseProPlan,
  restoreProPurchases,
} from '../src/services/purchases';
import { useAppStore } from '../src/store/useAppStore';
import { COLORS } from '../src/theme/tokens';

const PRO_BENEFITS = [
  'Unlimited Students (Free plan caps at 15)',
  'Unlimited Batches (Free plan caps at 1 batch)',
  'Branded PDF Fee Receipts & Monthly Statements',
  'Automated WhatsApp Fee & Absence Alert Templates',
  'Cloud Backup & Multi-Device Firestore Sync',
];

export default function PaywallScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const isPro = useAppStore((s) => s.isPro);
  const subscriptionPlan = useAppStore((s) => s.subscriptionPlan);
  const setProStatus = useAppStore((s) => s.setProStatus);

  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [selectedPlanId, setSelectedPlanId] = useState(FALLBACK_PLANS[1].identifier);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    logEvent(ANALYTICS_EVENTS.PAYWALL_VIEWED, { reason: params.reason || 'direct' });
    fetchProOfferings().then((res) => {
      if (res.plans?.length) {
        setPlans(res.plans);
        const annual = res.plans.find((p) => p.period === 'annual');
        setSelectedPlanId(annual?.identifier || res.plans[0].identifier);
      }
    });
  }, [params.reason]);

  const selectedPlan =
    plans.find((p) => p.identifier === selectedPlanId) || plans[0];

  const handlePurchase = async () => {
    setLoading(true);
    try {
      const result = await purchaseProPlan(selectedPlan);
      if (result.active) {
        setProStatus(true, selectedPlan.identifier);
        Alert.alert(
          'Welcome to CoachDesk Pro!',
          result.mode === 'sandbox'
            ? 'Pro unlocked in Sandbox preview mode. Connect RevenueCat Play Store keys before production release.'
            : 'Your Pro subscription is now active.',
          [{ text: 'Continue', onPress: () => router.back() }]
        );
      }
    } catch (err) {
      if (!err?.userCancelled) {
        Alert.alert('Purchase Failed', err?.message || 'Unable to complete purchase.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    setLoading(true);
    try {
      const result = await restoreProPurchases();
      if (result.restored) {
        setProStatus(true, 'restored');
        Alert.alert('Restored', 'Your CoachDesk Pro subscription has been restored.');
      } else {
        Alert.alert(
          'No Active Purchase Found',
          isRevenueCatConfigured()
            ? 'No previous subscription found for this store account.'
            : 'Store billing keys not configured yet (running in Sandbox mode).'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>
        <LessonCard tone="purple">
          <Badge label="COACHDESK PRO" variant="purple" />
          <Text className="mt-2.5 text-[24px] font-extrabold text-textPrimary">
            Grow Beyond {FREE_TIER_LIMITS.maxStudents} Students
          </Text>
          <Text className="mt-1 text-[14px] font-medium leading-5 text-textSecondary">
            {params.reason === 'student_limit'
              ? `You reached the Free limit of ${FREE_TIER_LIMITS.maxStudents} students.`
              : params.reason === 'batch_limit'
              ? `Free plan includes ${FREE_TIER_LIMITS.maxBatches} batch. Upgrade for unlimited batches.`
              : 'Built for growing coaching institutes and busy home tutors.'}
          </Text>

          <View className="mt-4 gap-2.5">
            {PRO_BENEFITS.map((item) => (
              <View key={item} className="flex-row items-center gap-2.5">
                <Ionicons name="checkmark-circle" size={20} color={COLORS.primaryPressed} />
                <Text className="flex-1 text-[14px] font-semibold text-textPrimary">
                  {item}
                </Text>
              </View>
            ))}
          </View>
        </LessonCard>

        {isPro ? (
          <FeedbackPanel
            variant="success"
            title="CoachDesk Pro is active"
            message={`Current plan: ${subscriptionPlan || 'Pro'}`}
          >
            <SecondaryButton
              title="Simulate cancel / downgrade to Free (QA)"
              compact
              onPress={() => setProStatus(false, null)}
            />
          </FeedbackPanel>
        ) : (
          <>
            <View className="gap-3">
              {plans.map((plan) => {
                const active = plan.identifier === selectedPlanId;
                return (
                  <AnswerOption
                    key={plan.identifier}
                    label={`${plan.title} — ${plan.priceString}`}
                    subtitle={plan.description}
                    state={active ? 'selected' : 'default'}
                    onPress={() => setSelectedPlanId(plan.identifier)}
                    rightSlot={plan.badge ? <Badge label={plan.badge} variant="pro" /> : undefined}
                  />
                );
              })}
            </View>

            <PrimaryButton
              title={`Continue with ${selectedPlan?.priceString || 'Pro'}`}
              onPress={handlePurchase}
              loading={loading}
            />

            <Pressable
              onPress={handleRestore}
              accessibilityRole="button"
              className="min-h-[44px] items-center justify-center"
            >
              <Text className="text-[14px] font-extrabold text-secondaryPressed">
                Restore purchases
              </Text>
            </Pressable>

            <Text className="text-center text-[12px] font-medium text-textSecondary">
              {isRevenueCatConfigured()
                ? 'Managed securely via Google Play / App Store.'
                : 'Sandbox mode active: set EXPO_PUBLIC_REVENUECAT_ANDROID_KEY in .env for live Play Store billing.'}
            </Text>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
