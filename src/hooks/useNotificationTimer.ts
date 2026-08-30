import { useEffect } from "react";

import { notify } from "@/services/notificationService";

import { getBirthdays } from "@/services/birthdayService";
import { getTodaysBirthdays } from "@/utils/birthdayUtils";

import { getAnniversaries } from "@/services/anniversaryService";
import { getTodaysAnniversaries } from "@/utils/anniversaryUtils";

import {
  buildTodayMessage,
  wasNotificationSentToday,
  markNotificationSent,
} from "@/utils/notificationUtils";

const CHECK_INTERVAL = 60 * 1000; // 1 minute

export function useNotificationTimer() {
  useEffect(() => {
    async function checkNotifications() {
      try {
        const alreadySent = wasNotificationSentToday();

        console.log("[NotificationTimer] Already sent today:", alreadySent);

        if (alreadySent) {
          console.log(
            "[NotificationTimer] Skipping - notification already sent today.",
          );

          return;
        }

        const birthdays = await getBirthdays();

        const anniversaries = await getAnniversaries();

        const todaysBirthdays = getTodaysBirthdays(birthdays);

        const todaysAnniversaries = getTodaysAnniversaries(anniversaries);

        const message = buildTodayMessage(todaysBirthdays, todaysAnniversaries);

        console.log("[NotificationTimer] Built message:", message);

        await notify("Today's Events", message);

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
