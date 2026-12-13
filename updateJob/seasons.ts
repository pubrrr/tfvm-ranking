export interface Season {
    name: string
    startDate: string
    finalDate: string
}

/**
 * A tournament counts for a season iff it is finished, falls on a Monday (Europe/Berlin)
 * and its date is within [startDate, finalDate). The season final is excluded by the `<` bound.
 * Update this file once per season via PR.
 */
export const seasons: Season[] = [{ name: '2027', startDate: '2027-01-11', finalDate: '2027-12-13' }]
