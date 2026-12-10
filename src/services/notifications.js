import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { reportError } from './analytics';

let handlerConfigured = false;

export function configureNotificationHandler() {
  if (handlerConfigured || Platform.OS === 'web') return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    handlerConfigured = true;
  } catch (err) {
    reportError(err, { stage: 'notification_handler' });
  }
}

/**
 * Requests notification permissions cleanly AFTER onboarding, never on frame one.
 */
export async function requestNotificationPermission() {
  if (Platform.OS === 'web') {
    return { granted: false, status: 'unsupported_web' };
  }
  try {
    configureNotificationHandler();
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return { granted: finalStatus === 'granted', status: finalStatus };
  } catch (err) {
    reportError(err, { stage: 'request_notification_permission' });
    return { granted: false, status: 'error' };
  }
}

export async function scheduleTutorReminder({ title, body, secondsFromNow = 5 }) {
  if (Platform.OS === 'web') {
    return { scheduled: false, reason: 'web_unsupported' };
  }
  try {
    configureNotificationHandler();
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      return { scheduled: false, reason: 'permission_denied' };
    }
    const id = await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, secondsFromNow),
      },
    });
    return { scheduled: true, id };
  } catch (err) {
    reportError(err, { stage: 'schedule_notification' });
    return { scheduled: false, reason: 'error' };
  }
}
