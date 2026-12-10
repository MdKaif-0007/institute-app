import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import { ANALYTICS_EVENTS, logEvent, reportError } from './analytics';

export const FREE_TIER_LIMITS = {
  maxStudents: 15,
  maxBatches: 1,
};

export const ENTITLEMENT_ID = 'pro';

export const FALLBACK_PLANS = [
  {
    identifier: 'coachdesk_pro_monthly',
    title: 'Pro Monthly',
    priceString: '₹199 / month',
    description: 'Unlimited students & batches, PDF receipts & scorecards',
    period: 'monthly',
  },
  {
    identifier: 'coachdesk_pro_annual',
    title: 'Pro Annual (Save 37%)',
    priceString: '₹1,499 / year',
    description: 'Best value — ₹125/month billed annually',
    period: 'annual',
    badge: 'BEST VALUE',
  },
];

let rcInitialized = false;

export function getRevenueCatApiKey() {
  if (Platform.OS === 'ios') {
    return process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '';
  }
  return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '';
}

export function isRevenueCatConfigured() {
  return Boolean(getRevenueCatApiKey());
}

export async function initializePurchases(appUserId = null) {
  const apiKey = getRevenueCatApiKey();
  if (!apiKey || Platform.OS === 'web') {
    return { configured: false };
  }
  if (rcInitialized) return { configured: true };
  try {
    Purchases.configure({ apiKey, appUserID: appUserId || undefined });
    rcInitialized = true;
    return { configured: true };
  } catch (err) {
    reportError(err, { stage: 'revenuecat_init' });
    return { configured: false };
  }
}

export async function fetchProOfferings() {
  if (!isRevenueCatConfigured() || Platform.OS === 'web') {
    return { source: 'sandbox_fallback', plans: FALLBACK_PLANS, rcPackages: [] };
  }
  try {
    await initializePurchases();
    const offerings = await Purchases.getOfferings();
    const current = offerings?.current;
    if (current?.availablePackages?.length) {
      const plans = current.availablePackages.map((pkg) => ({
        identifier: pkg.identifier,
        title: pkg.product.title,
        priceString: pkg.product.priceString,
        description: pkg.product.description,
        period: pkg.packageType === 'ANNUAL' ? 'annual' : 'monthly',
        badge: pkg.packageType === 'ANNUAL' ? 'BEST VALUE' : undefined,
        rcPackage: pkg,
      }));
      return { source: 'revenuecat', plans, rcPackages: current.availablePackages };
    }
    return { source: 'sandbox_fallback', plans: FALLBACK_PLANS, rcPackages: [] };
  } catch (err) {
    reportError(err, { stage: 'fetch_offerings' });
    return { source: 'sandbox_fallback', plans: FALLBACK_PLANS, rcPackages: [] };
  }
}

export async function purchaseProPlan(plan) {
  if (plan?.rcPackage && isRevenueCatConfigured() && Platform.OS !== 'web') {
    const { customerInfo } = await Purchases.purchasePackage(plan.rcPackage);
    const active = Boolean(customerInfo?.entitlements?.active?.[ENTITLEMENT_ID]);
    if (active) {
      logEvent(ANALYTICS_EVENTS.SUBSCRIPTION_PURCHASED, { planId: plan.identifier, mode: 'revenuecat' });
    }
    return { active, mode: 'revenuecat' };
  }

  // Sandbox/demo purchase path when running without store billing keys
  logEvent(ANALYTICS_EVENTS.SUBSCRIPTION_PURCHASED, {
    planId: plan?.identifier || 'sandbox_pro',
    mode: 'sandbox',
  });
  return { active: true, mode: 'sandbox' };
}

export async function restoreProPurchases() {
  if (isRevenueCatConfigured() && Platform.OS !== 'web') {
    try {
      await initializePurchases();
      const customerInfo = await Purchases.restorePurchases();
      const active = Boolean(customerInfo?.entitlements?.active?.[ENTITLEMENT_ID]);
      return { restored: active, mode: 'revenuecat' };
    } catch (err) {
      reportError(err, { stage: 'restore_purchases' });
      return { restored: false, mode: 'error', message: err?.message };
    }
  }
  return { restored: false, mode: 'sandbox' };
}

export function canAddBatch({ batchesCount, isPro }) {
  return isPro || batchesCount < FREE_TIER_LIMITS.maxBatches;
}

export function canAddStudent({ studentsCount, isPro }) {
  return isPro || studentsCount < FREE_TIER_LIMITS.maxStudents;
}
