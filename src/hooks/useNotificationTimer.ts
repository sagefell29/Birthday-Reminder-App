import { useEffect } from "react";

import { notify } from "@/services/notificationService";

import { getBirthdays } from "@/services/birthdayService";
import { getTodaysBirthdays } from "@/utils/birthdayUtils";

import { getAnniversaries } from "@/services/anniversaryService";
import { getTodaysAnniversaries } from "@/utils/anniversaryUtils";

import {
  buildNotificationMessage,
  markNotificationSent,
  getTodayKey,
} from "@/utils/notificationUtils";
import { daysUntilEvent, daysUntilDate } from "@/utils/dateUtils";

const CHECK_INTERVAL = 60 * 1000; // 1 minute (lightweight check loop)
const SETTINGS_KEY = "birthday_reminder_settings";

function getReminderIntervalHours(): number {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            if (typeof parsed.reminderInterval === 'number') {
                return parsed.reminderInterval;
            }
        } catch (e) {
            console.error("Failed to parse settings for notification check", e);
        }
    }
    return 24; // Default to 24 hours (once a day)
}

function areNotificationsEnabled(): boolean {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            if (typeof parsed.notificationsEnabled === 'boolean') {
                return parsed.notificationsEnabled;
            }
        } catch (e) {
            console.error("Failed to parse settings for notifications status check", e);
        }
    }
    return true; // Default to true
}

function shouldSendNotification(intervalHours: number): boolean {
    const lastSentTimestampStr = localStorage.getItem("birthday_notification_last_sent");
    const lastSentDateStr = localStorage.getItem("birthday_notification_date");
    const todayStr = getTodayKey();
    
    // If it's a new day, we definitely want to send the notification
    if (lastSentDateStr !== todayStr) {
        return true;
    }
    
    // If we've already sent it today and the interval is "Once every day" (24 hours), do not send again
    if (intervalHours >= 24) {
        return false;
    }
    
    // Otherwise, check if enough time has passed since the last notification
    if (!lastSentTimestampStr) {
        return true;
    }
    
    const lastSentTimestamp = parseInt(lastSentTimestampStr, 10);
    if (isNaN(lastSentTimestamp)) {
        return true;
    }
    
    const now = Date.now();
    const intervalMs = intervalHours * 60 * 60 * 1000;
    
    return (now - lastSentTimestamp) >= intervalMs;
}

export function useNotificationTimer() {
  useEffect(() => {
    async function checkNotifications() {
      try {
        const enabled = areNotificationsEnabled();
        if (!enabled) {
            console.log("[NotificationTimer] Notifications are disabled in settings.");
            return;
        }

        const intervalHours = getReminderIntervalHours();
        const shouldSend = shouldSendNotification(intervalHours);

        console.log(`[NotificationTimer] Check: interval = ${intervalHours}h, shouldSend = ${shouldSend}`);

        if (!shouldSend) {
          return;
        }

        const birthdays = await getBirthdays();

        const anniversaries = await getAnniversaries();

        const todaysBirthdays = getTodaysBirthdays(birthdays);

        const todaysAnniversaries = getTodaysAnniversaries(anniversaries);

        const upcomingBirthdays = birthdays.filter((b) => {
            const days = daysUntilEvent(b.date);
            return days > 0 && days <= 7;
        });

        const upcomingAnniversaries = anniversaries.filter((a) => {
            const days = daysUntilDate(a.date);
            return days > 0 && days <= 7;
        });

        const message = buildNotificationMessage(
            todaysBirthdays,
            todaysAnniversaries,
            upcomingBirthdays,
            upcomingAnniversaries
        );

        console.log("[NotificationTimer] Built message:", message);

        await notify("Today & Upcoming Events", message);

        markNotificationSent();
      } catch (error) {
        console.error("[NotificationTimer] Notification check failed:", error);
      }
    }

    checkNotifications();

    const interval = setInterval(checkNotifications, CHECK_INTERVAL);

    return () => clearInterval(interval);
  }, []);
}
