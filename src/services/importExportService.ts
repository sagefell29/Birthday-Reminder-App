import { save, open } from "@tauri-apps/plugin-dialog"

import {
    readTextFile,
    writeTextFile,
} from "@tauri-apps/plugin-fs"

import {
    getBirthdays,
    addBirthday,
} from "@/services/birthdayService"

import { getAnniversaries, addAnniversary } from "./anniversaryService"
import type { BackupFile } from "@/types/backup"
import { isBackupFile } from "@/utils/backupUtils"

function escapeCalendarText(value: string) {
    return value
        .replace(/\\/g, "\\\\")
        .replace(/\r\n|\r|\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;")
}

function foldCalendarLine(line: string) {
    const encoder = new TextEncoder()
    const chunks: string[] = []
    let chunk = ""
    let byteLength = 0

    for (const character of line) {
        const characterLength = encoder.encode(character).length
        if (byteLength + characterLength > 75) {
            chunks.push(chunk)
            chunk = ` ${character}`
            byteLength = 1 + characterLength
        } else {
            chunk += character
            byteLength += characterLength
        }
    }

    chunks.push(chunk)
    return chunks.join("\r\n")
}

function formatCalendarDate(date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new Error(`Invalid event date: ${date}`)
    }

    const parsedDate = new Date(`${date}T00:00:00Z`)
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
        throw new Error(`Invalid event date: ${date}`)
    }

    return date.replace(/-/g, "")
}

function createCalendarEvent(
    type: "birthday" | "anniversary",
    id: number | undefined,
    title: string,
    date: string,
    notes: string | undefined,
    index: number,
    timestamp: string,
) {
    const startDate = formatCalendarDate(date)
    const nextDate = new Date(`${date}T00:00:00Z`)
    nextDate.setUTCDate(nextDate.getUTCDate() + 1)
    const endDate = nextDate.toISOString().slice(0, 10).replace(/-/g, "")
    const uid = id === undefined
        ? `${type}-${encodeURIComponent(`${title}-${date}`)}-${index}@birthday-reminder-app`
        : `${type}-${id}@birthday-reminder-app`
    const eventTitle = type === "birthday"
        ? `${title}'s Birthday`
        : `${title} - Anniversary`
    const lines = [
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${timestamp}`,
        `DTSTART;VALUE=DATE:${startDate}`,
        `DTEND;VALUE=DATE:${endDate}`,
        "RRULE:FREQ=YEARLY",
        `SUMMARY:${escapeCalendarText(eventTitle)}`,
    ]

    const description = notes?.trim()
    if (description) {
        lines.push(`DESCRIPTION:${escapeCalendarText(description)}`)
    }

    lines.push("END:VEVENT")
    return lines
}

export async function exportCalendarEvents() {
    try {
        const birthdays = await getBirthdays()
        const anniversaries = await getAnniversaries()
        const filePath = await save({
            defaultPath: `event-calendar-${new Date().toISOString().slice(0, 10)}.ics`,
            filters: [
                {
                    name: "iCalendar",
                    extensions: ["ics"],
                },
            ],
        })

        if (!filePath) {
            return {
                success: false,
                message: "Export cancelled",
            }
        }

        const timestamp = new Date()
            .toISOString()
            .replace(/[-:]/g, "")
            .replace(/\.\d{3}/, "")
        const eventLines = [
            ...birthdays.flatMap((birthday, index) =>
                createCalendarEvent(
                    "birthday",
                    birthday.id,
                    birthday.title,
                    birthday.date,
                    birthday.notes,
                    index,
                    timestamp,
                )
            ),
            ...anniversaries.flatMap((anniversary, index) =>
                createCalendarEvent(
                    "anniversary",
                    anniversary.id,
                    anniversary.title,
                    anniversary.date,
                    anniversary.notes,
                    index,
                    timestamp,
                )
            ),
        ]
        const calendar = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Birthday Reminder App//Calendar Export//EN",
            "CALSCALE:GREGORIAN",
            ...eventLines,
            "END:VCALENDAR",
        ]
            .map(foldCalendarLine)
            .join("\r\n") + "\r\n"

        await writeTextFile(filePath, calendar)

        return {
            success: true,
            message: "Calendar events exported successfully",
        }
    } catch (error) {
        console.error(error)

        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "Calendar export failed",
        }
    }
}

export async function exportEvents() {
    try {
        const birthdays =
            await getBirthdays()

        const anniversaries =
            await getAnniversaries()

        const backup: BackupFile = {
            version: 1,
            exportedAt:
                new Date().toISOString(),
            birthdays,
            anniversaries,
        }

        const today =
            new Date()
                .toISOString()
                .split("T")[0]

        const filePath =
            await save({
                defaultPath:
                    `event-backup-${today}.json`,
                filters: [
                    {
                        name: "JSON",
                        extensions: ["json"],
                    },
                ],
            })

        if (!filePath) {
            return {
                success: false,
                message: "Export cancelled",
            }
        }

        await writeTextFile(
            filePath,
            JSON.stringify(
                backup,
                null,
                2
            )
        )

        return {
            success: true,
            message:
                "Events exported successfully",
        }

    } catch (error) {

        console.error(error)

        return {
            success: false,
            message:
                error instanceof Error
                    ? error.message
                    : "Export failed",
        }
    }
}

export async function importEvents() {
    try {

        const filePath =
            await open({
                multiple: false,
                filters: [
                    {
                        name: "JSON",
                        extensions: ["json"],
                    },
                ],
            })

        if (!filePath) {
            return {
                success: false,
                message:
                    "Import cancelled",
            }
        }

        const fileContent =
            await readTextFile(
                filePath as string
            )

        const parsed: unknown =
            JSON.parse(fileContent)

        let backup: BackupFile

        if (Array.isArray(parsed)) {

            backup = {
                version: 0,
                exportedAt: "",
                birthdays: parsed,
                anniversaries: [],
            }

        } else if (isBackupFile(parsed)) {backup = parsed} 
        
        else {
            throw new Error("Invalid backup file.")
        }

        //Birthdays Section
        if (!Array.isArray(backup.birthdays)) {
            return {
                success: false,
                message: "Invalid backup file format",
            }
        }

        const birthdays = backup.birthdays ?? []

        const existingBirthdays =
            await getBirthdays()

        let importedBirthdaysCount = 0
        let skippedBirthdaysCount = 0

        for (const birthday of birthdays) {

            const duplicate =
                existingBirthdays.some(
                    (existingBirthday) =>
                        existingBirthday.title
                            .trim()
                            .toLowerCase() ===
                        birthday.title
                            .trim()
                            .toLowerCase() &&
                        existingBirthday.date ===
                        birthday.date
                )

            if (duplicate) {
                skippedBirthdaysCount++
                continue
            }

            await addBirthday({
                title: birthday.title,
                date:
                    birthday.date,
                notes:
                    birthday.notes ?? "",
            })

            importedBirthdaysCount++

            existingBirthdays.push({
                ...birthday,
            })
        }

        //Anniversaries Section
        if (!Array.isArray(backup.anniversaries)) {
            return {
                success: false,
                message: "Invalid backup file format",
            }
        }

        const anniversaries = backup.anniversaries ?? []

        const existingAnniversaries =
            await getAnniversaries()

        let importedAnniversariesCount = 0
        let skippedAnniversariesCount = 0

        for (const anniversary of anniversaries) {
            const duplicate =
                existingAnniversaries.some(
                    (existingAnniversary) =>
                        existingAnniversary.title
                            .trim()
                            .toLowerCase() ===
                        anniversary.title
                            .trim()
                            .toLowerCase() &&
                        existingAnniversary.date ===
                        anniversary.date
                )

            if (duplicate) {
                skippedAnniversariesCount++
                continue
            }

            await addAnniversary({
                title: anniversary.title,
                date:
                    anniversary.date,
                notes:
                    anniversary.notes ?? "",
            })

            importedAnniversariesCount++

            existingAnniversaries.push({
                ...anniversary,
            })
        }

        return {
            success: true,
            message:
                `Imported ${importedBirthdaysCount} birthdays. Skipped ${skippedBirthdaysCount} duplicates.\n` +
                `Imported ${importedAnniversariesCount} anniversaries. Skipped ${skippedAnniversariesCount} duplicates.`,
        }

    } catch (error) {

        console.error(error)

        return {
            success: false,
            message:
                error instanceof Error
                    ? error.message
                    : "Import failed",
        }
    }
}