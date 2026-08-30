import type { Anniversary } from "@/types/anniversary"
import type { Birthday } from "@/types/birthday"
import { isEventToday, daysUntilEvent, daysUntilDate } from "./dateUtils"

export function buildNotificationMessage(
    todaysBirthdays: Birthday[],
    todaysAnniversaries: Anniversary[],
    upcomingBirthdays: Birthday[],
    upcomingAnniversaries: Anniversary[]
) {
    const lines: string[] = []

    // --- TODAY'S EVENTS ---
    if (todaysBirthdays.length > 0 || todaysAnniversaries.length > 0) {
        lines.push("🎉 TODAY'S EVENTS")
        
        if (todaysBirthdays.length > 0) {
            lines.push("  🎂 Birthdays:")
            todaysBirthdays.forEach((b) => lines.push(`    • ${b.title}`))
        }
        
        if (todaysAnniversaries.length > 0) {
            lines.push("  💍 Anniversaries:")
            todaysAnniversaries.forEach((a) => lines.push(`    • ${a.title}`))
        }
    }

    // --- UPCOMING EVENTS (NEXT 7 DAYS) ---
    const upcomingBdays = upcomingBirthdays
        .filter((b) => !isEventToday(b.date))
        .sort((a, b) => daysUntilEvent(a.date) - daysUntilEvent(b.date))
        
    const upcomingAnnis = upcomingAnniversaries
        .filter((a) => !isEventToday(a.date))
        .sort((a, b) => daysUntilDate(a.date) - daysUntilDate(b.date))

    if (upcomingBdays.length > 0 || upcomingAnnis.length > 0) {
        if (lines.length > 0) {
            lines.push("")
        }
        lines.push("📅 UPCOMING (NEXT 7 DAYS)")
        
        if (upcomingBdays.length > 0) {
            lines.push("  🎂 Birthdays:")
            upcomingBdays.forEach((b) => {
                const days = daysUntilEvent(b.date)
                lines.push(`    • ${b.title} (in ${days} day${days > 1 ? 's' : ''})`)
            })
        }
        
        if (upcomingAnnis.length > 0) {
            lines.push("  💍 Anniversaries:")
            upcomingAnnis.forEach((a) => {
                const days = daysUntilDate(a.date)
                lines.push(`    • ${a.title} (in ${days} day${days > 1 ? 's' : ''})`)
            })
        }
    }

    if (lines.length === 0) {
        lines.push("No events today or in the next 7 days.")
    }

    return lines.join("\n")
}

export function buildTodayMessage(
    birthdays: Birthday[],
    anniversaries: Anniversary[]
) {
    const lines: string[] = []

    if (birthdays.length > 0) {

        lines.push("🎂 Birthdays")

        birthdays.forEach((birthday) =>
            lines.push(`• ${birthday.title}`)
        )
    }

    if (anniversaries.length > 0) {

        if (lines.length > 0) {
            lines.push("")
        }

        lines.push("💍 Anniversaries")

        anniversaries.forEach((anniversary) =>
            lines.push(`• ${anniversary.title}`)
        )
    }

    if (anniversaries.length === 0 && birthdays.length === 0) {
        lines.push("No birthdays or anniversaries today.")
    }

    return lines.join("\n")
}

export function getTodayKey() {
    return new Date()
        .toISOString()
        .split("T")[0]
}

const STORAGE_KEY =
    "birthday_notification_date"

export function wasNotificationSentToday() {
    const lastSent =
        localStorage.getItem(
            STORAGE_KEY
        )

    return lastSent === getTodayKey()
}

export function markNotificationSent() {
    localStorage.setItem(
        STORAGE_KEY,
        getTodayKey()
    )
    localStorage.setItem(
        "birthday_notification_last_sent",
        Date.now().toString()
    )
}