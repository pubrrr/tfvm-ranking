import { describe, expect, it } from 'vitest'
import { countsForSeason, isMonday, toLocalDate } from './dateFilter.ts'
import { seasons } from './seasons.ts'

const season2027 = seasons[0]!

describe('toLocalDate', () => {
    it('maps a UTC-midnight-quirk date to the Berlin local date', () => {
        // '2026-12-06T23:00:00.000Z' is Monday 07.12.2026 00:00 CET.
        expect(toLocalDate('2026-12-06T23:00:00.000Z')).toBe('2026-12-07')
    })

    it('handles summer time (CEST) the same way', () => {
        // Monday 05.07.2027 00:00 CEST is stored as '2027-07-04T22:00:00.000Z'.
        expect(toLocalDate('2027-07-04T22:00:00.000Z')).toBe('2027-07-05')
    })
})

describe('isMonday', () => {
    it('accepts a Monday', () => {
        expect(isMonday('2026-12-07')).toBe(true)
        expect(isMonday('2027-01-11')).toBe(true)
    })

    it('rejects other weekdays', () => {
        expect(isMonday('2026-12-06')).toBe(false)
        expect(isMonday('2026-12-08')).toBe(false)
        expect(isMonday('2026-12-12')).toBe(false)
    })
})

describe('countsForSeason', () => {
    it('includes the start date and excludes the final date', () => {
        expect(countsForSeason('2027-01-11', season2027)).toBe(true)
        expect(countsForSeason('2027-12-13', season2027)).toBe(false)
    })

    it('accepts dates within the season', () => {
        expect(countsForSeason('2027-06-07', season2027)).toBe(true)
        expect(countsForSeason('2027-12-12', season2027)).toBe(true)
    })

    it('rejects dates outside the season', () => {
        expect(countsForSeason('2027-01-10', season2027)).toBe(false)
        expect(countsForSeason('2026-12-07', season2027)).toBe(false)
        expect(countsForSeason('2027-12-14', season2027)).toBe(false)
    })
})
