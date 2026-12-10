import { syncOperationToFirestore } from './firebase';
import { ANALYTICS_EVENTS, logEvent, reportError } from './analytics';

/**
 * Pure queue helper for flushing pending offline mutations in FIFO order.
 * Stops on first network failure so remaining operations stay safely queued.
 */
export async function flushQueueItems(queue = [], syncFn = syncOperationToFirestore) {
  if (!queue.length) {
    return { syncedCount: 0, remaining: [], errors: [] };
  }

  const remaining = [];
  const errors = [];
  let syncedCount = 0;

  for (let i = 0; i < queue.length; i += 1) {
    const item = queue[i];
    try {
      await syncFn(item);
      syncedCount += 1;
    } catch (err) {
      reportError(err, { stage: 'offline_queue_flush', operationId: item.id });
      errors.push({ id: item.id, message: err?.message || 'Sync failed' });
      // Preserve this failed item and all subsequent items in order
      remaining.push(...queue.slice(i));
      break;
    }
  }

  if (syncedCount > 0) {
    logEvent(ANALYTICS_EVENTS.OFFLINE_SYNC_FLUSHED, { syncedCount });
  }

  return { syncedCount, remaining, errors };
}
