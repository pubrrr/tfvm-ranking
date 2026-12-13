import type { Season } from './seasons.ts'

/**
 * Kickertool stores the tournament date as UTC although it represents local midnight in
 * Berlin, e.g. '2026-12-06T23:00:00.000Z' is Monday 07.12.2026 00:00 CET. Shifting by the
 * offset of the Berlin winter time (UTC+1) plus one hour of margin moves any such date
 * onto its local calendar day in UTC.
 */
const DATE_QUIRK_OFFSET_HOURS = 3

/** Converts an API date (UTC ISO string representing Berlin local midnight) to the local YYYY-MM-DD date. */
export function toLocalDate(dateIso: string): string {
    const shifted = new Date(dateIso)
    shifted.setUTCHours(shifted.getUTCHours() + DATE_QUIRK_OFFSET_HOURS)
    return shifted.toISOString().slice(0, 10)
}

export function isMonday(localDate: string): boolean {
    return new Date(`${localDate}T00:00:00Z`).getUTCDay() === 1
}

export function countsForSeason(localDate: string, season: Season): boolean {
    return season.startDate <= localDate && localDate < season.finalDate
}
