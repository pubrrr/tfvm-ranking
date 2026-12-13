import type { TournamentResult } from '../../updateJob/resultType.ts'
import { getPointsForRank, wasRoundOf16Played } from './points.ts'

export interface PlayerParticipation {
    tournamentId: string
    date: string
    rank: number
    points: number
}

export interface RankedPlayer {
    entryId: string
    name: string
    points: number
    participationCount: number
    /** Punkte / Teilnahmen. */
    average: number
    rank: number
    /** Top 20 qualify for the season final. */
    qualifiesForFinal: boolean
    history: PlayerParticipation[]
}

/**
 * Aggregates all tournaments of a season into a per-player ranking:
 * Punkte (sum), Teilnahmen (count), ⌀ (Punkte / Teilnahmen).
 *
 * Sort: Punkte desc → ⌀ desc → Teilnahmen asc → name asc. The first 20 players qualify
 * for the season final.
 */
export function computeSeasonRanking(tournaments: TournamentResult[]): RankedPlayer[] {
    const byPlayer = new Map<string, { name: string; points: number; history: PlayerParticipation[] }>()

    for (const tournament of tournaments) {
        const roundOf16Played = wasRoundOf16Played(tournament.matches)
        for (const standing of tournament.standings) {
            const points = getPointsForRank(standing.rank, roundOf16Played)
            const player = byPlayer.get(standing.entryId) ?? { name: standing.name, points: 0, history: [] }
            player.points += points
            player.history.push({ tournamentId: tournament.id, date: tournament.date, rank: standing.rank, points })
            byPlayer.set(standing.entryId, player)
        }
    }

    const ranked: RankedPlayer[] = [...byPlayer.entries()].map(([entryId, player]) => ({
        entryId,
        name: player.name,
        points: player.points,
        participationCount: player.history.length,
        average: player.points / player.history.length,
        rank: 0,
        qualifiesForFinal: false,
        history: player.history.sort((a, b) => a.date.localeCompare(b.date)),
    }))

    ranked.sort(
        (a, b) =>
            b.points - a.points ||
            b.average - a.average ||
            a.participationCount - b.participationCount ||
            a.name.localeCompare(b.name, 'de'),
    )

    return ranked.map((player, index) => ({
        ...player,
        rank: index + 1,
        qualifiesForFinal: index < 20,
    }))
}
