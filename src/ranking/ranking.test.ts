import { describe, expect, it } from 'vitest'
import type { RawMatch, TournamentResult } from '../../updateJob/resultType.ts'
import { computeSeasonRanking, type RankedPlayer } from './ranking.ts'

let tournamentCounter = 0

function makeTournament(
    date: string,
    ranks: number[],
    matches: RawMatch[] = [],
    playerNames?: string[],
): TournamentResult {
    tournamentCounter++
    return {
        id: `tio:t${tournamentCounter}`,
        name: `Turnier ${tournamentCounter}`,
        date,
        standings: ranks.map((rank, index) => ({
            entryId: `p${playerNames?.[index] ?? String(index + 1)}`,
            name: playerNames?.[index] ?? `Spieler ${index + 1}`,
            rank,
        })),
        qualificationStandings: [],
        matches,
    }
}

describe('computeSeasonRanking', () => {
    it('returns an empty ranking for an empty season', () => {
        expect(computeSeasonRanking([])).toEqual([])
    })

    it('sums points and counts participations across tournaments', () => {
        const ranking = computeSeasonRanking([
            makeTournament('2027-01-11', [1, 2, 3]),
            makeTournament('2027-01-18', [3, 1, 2]),
        ])
        const player1 = ranking.find((player) => player.name === 'Spieler 1')!
        expect(player1.points).toBe(50 + 43)
        expect(player1.participationCount).toBe(2)
        expect(player1.average).toBeCloseTo((50 + 43) / 2)
    })

    it('sorts by points descending', () => {
        const ranking = computeSeasonRanking([makeTournament('2027-01-11', [1, 2, 3, 4, 13])])
        expect(ranking.map((player) => player.points)).toEqual([50, 46, 43, 39, 30])
    })

    it('breaks a full tie by name', () => {
        const ranking = computeSeasonRanking([
            makeTournament('2027-01-11', [5, 5, 5, 5], [], ['Zoe', 'Adam', 'Mia', 'Ben']),
        ])
        expect(ranking.map((player) => player.name)).toEqual(['Adam', 'Ben', 'Mia', 'Zoe'])
    })

    it('marks the top 20 players as qualified for the final', () => {
        const tournaments = [
            makeTournament(
                '2027-01-11',
                Array.from({ length: 21 }, (_, index) => index + 1),
            ),
        ]
        const ranking = computeSeasonRanking(tournaments)
        expect(ranking).toHaveLength(21)
        expect(ranking.filter((player) => player.qualifiesForFinal)).toHaveLength(20)
        expect(ranking[19].qualifiesForFinal).toBe(true)
        expect(ranking[20].qualifiesForFinal).toBe(false)
    })

    it('keeps a per-tournament history sorted by date', () => {
        const ranking = computeSeasonRanking([
            makeTournament('2027-01-18', [2, 1]),
            makeTournament('2027-01-11', [1, 2]),
        ])
        const player: RankedPlayer | undefined = ranking.find((p) => p.name === 'Spieler 1')
        expect(player?.history.map((entry) => entry.date)).toEqual(['2027-01-11', '2027-01-18'])
        expect(player?.history.map((entry) => entry.points)).toEqual([50, 46])
    })
})
