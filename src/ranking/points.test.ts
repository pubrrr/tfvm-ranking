import { describe, expect, it } from 'vitest'
import type { RawMatch } from '../../updateJob/resultType.ts'
import { getPointsForRank, wasRoundOf16Played } from './points.ts'

describe('getPointsForRank', () => {
    it('gives the fixed points for ranks 1–4', () => {
        expect(getPointsForRank(1, true)).toBe(50)
        expect(getPointsForRank(2, true)).toBe(46)
        expect(getPointsForRank(3, true)).toBe(43)
        expect(getPointsForRank(4, true)).toBe(39)
    })

    it('gives 36 points for ranks 5–8', () => {
        expect(getPointsForRank(5, true)).toBe(36)
        expect(getPointsForRank(6, true)).toBe(36)
        expect(getPointsForRank(7, true)).toBe(36)
        expect(getPointsForRank(8, true)).toBe(36)
    })

    it('gives 33 points for ranks 9–12 when a round of 16 was played', () => {
        for (let rank = 9; rank <= 12; rank++) {
            expect(getPointsForRank(rank, true)).toBe(33)
        }
    })

    it('gives only 30 points for ranks 9–12 when no round of 16 was played', () => {
        for (let rank = 9; rank <= 12; rank++) {
            expect(getPointsForRank(rank, false)).toBe(30)
        }
    })

    it('gives 30 points for rank 13 and beyond', () => {
        expect(getPointsForRank(13, true)).toBe(30)
        expect(getPointsForRank(13, false)).toBe(30)
        expect(getPointsForRank(24, true)).toBe(30)
    })
})

let matchCounter = 0

function eliminationMatch(roundName: string | null, entryIds: string[]): RawMatch {
    matchCounter++
    return {
        id: `m${matchCounter}`,
        stageId: 'stage-2',
        groupId: 'ko',
        roundName,
        state: 'finished',
        stageMode: 'elimination',
        entries: entryIds.map((id) => ({ id, name: `Player ${id}`, players: [{ id, name: `Player ${id}` }] })),
    }
}

describe('wasRoundOf16Played', () => {
    it('detects a FINALS-1-8 round', () => {
        const matches = [
            eliminationMatch('FINALS-1-4', ['1', '2']),
            eliminationMatch('FINALS-1-8', ['3', '4']),
            eliminationMatch('FINALS-1-8', ['5', '6']),
        ]
        expect(wasRoundOf16Played(matches)).toBe(true)
    })

    it('returns false when only later KO rounds exist', () => {
        const matches = [
            eliminationMatch('FINALS-1-1', ['1', '2']),
            eliminationMatch('FINALS-1-2', ['3', '4']),
            eliminationMatch('FINALS-1-4', ['5', '6']),
            eliminationMatch('THIRD_PLACE', ['7', '8']),
        ]
        expect(wasRoundOf16Played(matches)).toBe(false)
    })

    it('detects an unnamed round with 8 matches and 16 distinct entries', () => {
        const matches = Array.from({ length: 8 }, (_, index) =>
            eliminationMatch(null, [String(2 * index + 1), String(2 * index + 2)]),
        )
        expect(wasRoundOf16Played(matches)).toBe(true)
    })

    it('does not count a round with 8 matches but fewer than 16 distinct entries', () => {
        const matches = Array.from({ length: 8 }, (_, index) =>
            eliminationMatch(null, [String(index + 1), String(index + 2)]),
        )
        expect(wasRoundOf16Played(matches)).toBe(false)
    })

    it('detects a FINALS-1-8 round even when it contains bye matches', () => {
        const matches = [
            ...Array.from({ length: 6 }, (_, index) =>
                eliminationMatch('FINALS-1-8', [String(index + 1), String(index + 9)]),
            ),
            eliminationMatch('FINALS-1-8', ['7']),
            eliminationMatch('FINALS-1-8', ['8']),
        ]
        expect(wasRoundOf16Played(matches)).toBe(true)
    })

    it('ignores qualification-stage matches', () => {
        const qualificationMatch: RawMatch = {
            ...eliminationMatch('FINALS-1-8', ['1', '2']),
            stageMode: 'qualification',
        }
        expect(wasRoundOf16Played([qualificationMatch])).toBe(false)
    })
})
