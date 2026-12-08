import { Notification } from '../models/index.js';
import {
  dispatchWhatsAppNotification,
  isWhatsAppConfigured
} from '../integrations/whatsapp/whatsappService.js';
import { releaseExpiredHolds } from '../services/availabilityService.js';

let workerTimer = null;

export const runBackgroundMaintenanceTick = async () => {
  try {
    await releaseExpiredHolds();

    if (isWhatsAppConfigured()) {
      const dueNotifications = await Notification.find({
        channel: 'whatsapp',
        deliveryStatus: 'queued',
        nextRetryAt: { $lte: new Date() }
      })
        .limit(10)
        .select('_id')
        .lean();

      for (const item of dueNotifications) {
        await dispatchWhatsAppNotification(item._id);
      }
    }
  } catch (err) {
    console.error('[BackgroundWorker] Tick error:', err.message);
  }
};

export const startBackgroundWorkers = (intervalMs = 60_000) => {
  if (workerTimer) return workerTimer;
  workerTimer = setInterval(runBackgroundMaintenanceTick, intervalMs);
  if (workerTimer.unref) {
    workerTimer.unref();
  }
  return workerTimer;
};

export const stopBackgroundWorkers = () => {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
  }
};
