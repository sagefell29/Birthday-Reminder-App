import type { Anniversary } from "@/types/anniversary"

import type { Birthday } from "@/types/birthday"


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
}