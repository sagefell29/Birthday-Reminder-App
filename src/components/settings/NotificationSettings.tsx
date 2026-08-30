import { notify } from "@/services/notificationService"
import { Button } from "@/components/ui/button"
import { getBirthdays } from "@/services/birthdayService"
import { getTodaysBirthdays } from "@/utils/birthdayUtils"
import { getAnniversaries } from "@/services/anniversaryService"
import { getTodaysAnniversaries } from "@/utils/anniversaryUtils"
import { buildNotificationMessage, wasNotificationSentToday } from "@/utils/notificationUtils"
import { useSettings } from "@/hooks/useSettings"
import { daysUntilEvent, daysUntilDate } from "@/utils/dateUtils"

interface ToggleProps {
    label: string
    description: string
    checked: boolean
    onChange: (checked: boolean) => void
}

function SettingsToggle({ label, description, checked, onChange }: ToggleProps) {
    return (
        <div className="flex items-center justify-between p-4 bg-neutral-900 border border-neutral-800 rounded-xl hover:border-neutral-700 transition duration-200">
            <div className="space-y-1 pr-4">
                <div className="font-semibold text-neutral-100">{label}</div>
                <div className="text-sm text-neutral-400">{description}</div>
            </div>
            <button
                type="button"
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    checked ? 'bg-blue-600' : 'bg-neutral-800'
                }`}
            >
                <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        checked ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
            </button>
        </div>
    )
}

export default function NotificationSettings() {
    const { settings, updateSetting } = useSettings()

    const handleSendTest = async () => {
        try {
            const birthdays = await getBirthdays()
            const anniversaries = await getAnniversaries()

            const todaysBirthdays = getTodaysBirthdays(birthdays)
            const todaysAnniversaries = getTodaysAnniversaries(anniversaries)

            const upcomingBirthdays = birthdays.filter((b) => {
                const days = daysUntilEvent(b.date)
                return days > 0 && days <= 7
            })

            const upcomingAnniversaries = anniversaries.filter((a) => {
                const days = daysUntilDate(a.date)
                return days > 0 && days <= 7
            })

            const message = buildNotificationMessage(
                todaysBirthdays,
                todaysAnniversaries,
                upcomingBirthdays,
                upcomingAnniversaries
            )
            const wasSentToday = wasNotificationSentToday()

            const fullMessage = `${message}\n\nStatus of 'wasNotificationSentToday': ${wasSentToday}`

            await notify("Today & Upcoming Events (Test)", fullMessage)
        } catch (error) {
            console.error("Failed to send test notification:", error)
        }
    }

    return (
        <div className="space-y-5">
            <SettingsToggle
                label="Enable Notifications"
                description="Turn reminder notifications on or off globally."
                checked={settings.notificationsEnabled}
                onChange={(val) => updateSetting("notificationsEnabled", val)}
            />

            <SettingsToggle
                label="Launch on Startup"
                description="Start the reminder app automatically when your computer boots up."
                checked={settings.launchOnStartup}
                onChange={(val) => updateSetting("launchOnStartup", val)}
            />

            <SettingsToggle
                label="Minimize to Tray on Close"
                description="Hides the application window to the system tray instead of exiting when closed."
                checked={settings.minimizeToTray}
                onChange={(val) => updateSetting("minimizeToTray", val)}
            />

            <div className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-neutral-900 border border-neutral-800 rounded-xl hover:border-neutral-700 transition duration-200 gap-4">
                <div className="space-y-1">
                    <div className="font-semibold text-neutral-100">Reminder Frequency</div>
                    <div className="text-sm text-neutral-400">Configure how often the application checks for upcoming birthdays and anniversaries.</div>
                </div>
                <select
                    value={settings.reminderInterval}
                    onChange={(e) => updateSetting("reminderInterval", parseInt(e.target.value, 10))}
                    className="rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-100 p-2 focus:outline-none focus:ring-2 focus:ring-blue-600 transition min-w-[160px]"
                >
                    <option value={3}>Every 3 Hours</option>
                    <option value={6}>Every 6 Hours</option>
                    <option value={12}>Every 12 Hours</option>
                    <option value={24}>Once Every Day</option>
                </select>
            </div>

            <div className="pt-2">
                <Button
                    onClick={handleSendTest}
                    className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition duration-150"
                >
                    Send Test Notification
                </Button>
            </div>
        </div>
    )
}