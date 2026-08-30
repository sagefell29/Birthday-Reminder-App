import { notify } from "@/services/notificationService"
import { Button } from "@/components/ui/button"
import { getBirthdays } from "@/services/birthdayService"
import { getTodaysBirthdays } from "@/utils/birthdayUtils"
import { getAnniversaries } from "@/services/anniversaryService"
import { getTodaysAnniversaries } from "@/utils/anniversaryUtils"
import { buildTodayMessage, wasNotificationSentToday } from "@/utils/notificationUtils"

export default function NotificationSettings() {
    const handleSendTest = async () => {
        try {
            const birthdays = await getBirthdays()
            const anniversaries = await getAnniversaries()

            const todaysBirthdays = getTodaysBirthdays(birthdays)
            const todaysAnniversaries = getTodaysAnniversaries(anniversaries)

            const message = buildTodayMessage(todaysBirthdays, todaysAnniversaries)
            const wasSentToday = wasNotificationSentToday()

            const fullMessage = `${message}\n\nStatus of 'wasNotificationSentToday': ${wasSentToday}]`

            await notify("Today's Events (Test)", fullMessage)
        } catch (error) {
            console.error("Failed to send test notification:", error)
        }
    }

    return (
        <div className="space-y-3">

            <Button
                onClick={handleSendTest}
                className="rounded-md bg-blue-600 px-4 py-2 text-white"
            >
                Send Test Notification
            </Button>

        </div>
    )
}