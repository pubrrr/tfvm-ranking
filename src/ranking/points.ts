import type { RawMatch } from '../../updateJob/resultType.ts'

/**
 * Points per final placement (Kickerstudio TFVM DYP):
 * 1→50, 2→46, 3→43, 4→39, 5–8→36, 9–12→33 (only if a round of 16 was played, else 30), 13+→30.
 */
export function getPointsForRank(rank: number, roundOf16Played: boolean): number {
    if (rank === 1) return 50
    if (rank === 2) return 46
    if (rank === 3) return 43
    if (rank === 4) return 39
    if (rank <= 8) return 36
    if (rank <= 12) return roundOf16Played ? 33 : 30
    return 30
}

/**
 * A round of 16 (Achtelfinale) was played iff the elimination stage contains a KO round with
 * 8 matches — either named `FINALS-1-8` or identifiable by 8 matches with 16 distinct entries.
 */
export function wasRoundOf16Played(matches: RawMatch[]): boolean {
    const eliminationMatches = matches.filter((match) => match.stageMode === 'elimination')
    const byRound = new Map<string, RawMatch[]>()
    for (const match of eliminationMatches) {
        const roundName = match.roundName ?? ''
        const roundMatches = byRound.get(roundName) ?? []
        roundMatches.push(match)
        byRound.set(roundName, roundMatches)
    }

    for (const [roundName, roundMatches] of byRound) {
        if (roundName === 'FINALS-1-8') {
            return true
        }
        const distinctEntries = new Set(roundMatches.flatMap((match) => match.entries.map((entry) => entry.id)))
        if (roundMatches.length === 8 && distinctEntries.size === 16) {
            return true
        }
    }
    return false
}
