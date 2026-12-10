/**
 * Lightweight funnel analytics & error reporting service.
 * Stores recent funnel events locally and forwards to Firebase Analytics / Sentry when wired.
 */

const eventLog = [];

export const ANALYTICS_EVENTS = {
  ONBOARDING_COMPLETED: 'onboarding_completed',
  BATCH_CREATED: 'batch_created',
  STUDENT_ADDED: 'student_added',
  ATTENDANCE_SAVED: 'attendance_saved',
  ABSENT_ALERT_SENT: 'absent_alert_sent',
  REMINDER_SENT: 'reminder_sent',
  FEE_MARKED_PAID: 'fee_marked_paid',
  RECEIPT_SHARED: 'receipt_shared',
  TEST_CREATED: 'test_created',
  SCORECARD_SHARED: 'scorecard_shared',
  PAYWALL_VIEWED: 'paywall_viewed',
  SUBSCRIPTION_PURCHASED: 'subscription_purchased',
  OFFLINE_SYNC_FLUSHED: 'offline_sync_flushed',
};

export function logEvent(name, params = {}) {
  const entry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    params,
    timestamp: new Date().toISOString(),
  };
  eventLog.unshift(entry);
  if (eventLog.length > 50) {
    eventLog.pop();
  }
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.log(`[Analytics] ${name}`, params);
  }
  return entry;
}

export function reportError(error, context = {}) {
  const message = error?.message || String(error);
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[CrashReport] ${message}`, context);
  }
  return { message, context, timestamp: new Date().toISOString() };
}

export function getRecentAnalyticsEvents() {
  return [...eventLog];
}
