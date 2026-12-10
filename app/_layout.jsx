import '../global.css';
import NetInfo from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { initializePurchases } from '../src/services/purchases';
import { useAppStore } from '../src/store/useAppStore';
import { COLORS } from '../src/theme/tokens';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnReconnect: true,
    },
  },
});

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const setNetworkOnline = useAppStore((s) => s.setNetworkOnline);
  const [hydrated, setHydrated] = useState(useAppStore.persist.hasHydrated());

  useEffect(() => {
    const unsub = useAppStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
    if (useAppStore.persist.hasHydrated()) {
      setHydrated(true);
    }
    return unsub;
  }, []);

  useEffect(() => {
    initializePurchases();
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setNetworkOnline(online);
    });
    return () => unsubscribe();
  }, [setNetworkOnline]);

  useEffect(() => {
    if (!hydrated) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboardingCompleted && !inOnboarding) {
      router.replace('/onboarding');
    } else if (onboardingCompleted && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [hydrated, onboardingCompleted, segments, router]);

  if (!hydrated) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.background },
        headerShadowVisible: false,
        headerTintColor: COLORS.textPrimary,
        headerTitleStyle: { fontWeight: '800', fontSize: 18 },
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen
        name="paywall"
        options={{ title: 'Upgrade to CoachDesk Pro', presentation: 'modal' }}
      />
      <Stack.Screen
        name="batch-form"
        options={{ title: 'Batch Details', presentation: 'modal' }}
      />
      <Stack.Screen
        name="student-form"
        options={{ title: 'Student Details', presentation: 'modal' }}
      />
      <Stack.Screen
        name="receipt-modal"
        options={{ title: 'Fee & UPI Payment', presentation: 'modal' }}
      />
      <Stack.Screen
        name="test-form"
        options={{ title: 'New MCQ Test', presentation: 'modal' }}
      />
      <Stack.Screen
        name="test-scores"
        options={{ title: 'Scores & Scorecard' }}
      />
      <Stack.Screen
        name="settings"
        options={{ title: 'Institute Settings' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <RootNavigator />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
