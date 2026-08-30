import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";

export async function notify(title: string, body: string) {
  console.log("[NotificationService] notify() called", {
    title,
    body,
  });

  let permissionGranted = await isPermissionGranted();

  if (!permissionGranted) {
    const permission = await requestPermission();
    
    permissionGranted = permission === "granted";
  }

  if (!permissionGranted) {
    console.warn("[NotificationService] Notification permission denied.");

    return;
  }

  console.log("[NotificationService] Sending notification...");

  await sendNotification({
    title,
    body,
  });

  console.log("[NotificationService] sendNotification() completed.");
}
