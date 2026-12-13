import { getGroupEntries, getMatches, getStandings, getTournamentDetails } from './api.ts'
import type { GroupEntry, QualificationStanding, RawMatch, Standing, TournamentResult } from './resultType.ts'

const MONSTER_DYP = 'monster_dyp'
const ELIMINATION = 'elimination'

/** Fetches all data of a single tournament and maps it into the stored `TournamentResult` shape. */
export async function fetchTournamentResult(id: string, name: string, date: string): Promise<TournamentResult> {
    console.log(`Processing tournament ${name} (${id})...`)
    const detail = await getTournamentDetails(id)

    const dypDiscipline = detail.disciplines.find((discipline) => discipline.entryType === MONSTER_DYP)
    if (dypDiscipline === undefined) {
        throw new Error(`Tournament ${id} has no discipline of type ${MONSTER_DYP}.`)
    }

    const groups = dypDiscipline.stages.flatMap((stage) => stage.groups)
    const qualificationGroup = groups.find((group) => group.tournamentMode === MONSTER_DYP)
    if (qualificationGroup === undefined) {
        throw new Error(`Tournament ${id} has no qualification group of type ${MONSTER_DYP}.`)
    }
    const eliminationGroups = groups.filter((group) => group.tournamentMode === ELIMINATION)
    if (eliminationGroups.length === 0) {
        throw new Error(`Tournament ${id} has no elimination groups.`)
    }

    // Usually there is a single KO group whose standings hold the final ranking (rank 1..N for
    // every player). If the tournament has several brackets, take the largest one and warn.
    const groupStandings = await Promise.all(
        eliminationGroups.map(async (group) => ({
            group,
            standings: await getStandings(id, group.id),
            entries: await getGroupEntries(id, group.id),
        })),
    )
    const finalGroupStandings =
        eliminationGroups.length === 1
            ? groupStandings[0]
            : groupStandings.reduce((best, current) =>
                  current.standings.length > best.standings.length ? current : best,
              )
    if (eliminationGroups.length > 1) {
        console.log(
            `  Warning: ${eliminationGroups.length} elimination groups, using group "${finalGroupStandings.group.name}" for the final ranking.`,
        )
    }

    const qualificationStandings: QualificationStanding[] = (await getStandings(id, qualificationGroup.id)).map(
        (entry) => ({
            entryId: entry.entry.id,
            name: entry.entry.name.trim(),
            matches: entry.matches,
            goalsDiff: entry.goalsDiff,
            setsDiff: entry.setsDiff,
            averageBh1: entry.averageBh1,
            correctedPointsPerMatch: entry.correctedPointsPerMatch,
        }),
    )

    const matches: RawMatch[] = [
        ...(await getMatches(id, qualificationGroup.id)).map((match) => ({
            ...match,
            roundName: match.roundName ?? null,
            stageMode: 'qualification' as const,
        })),
        ...(await Promise.all(eliminationGroups.map((group) => getMatches(id, group.id)))).flatMap((groupMatches) =>
            groupMatches.map((match) => ({
                ...match,
                roundName: match.roundName ?? null,
                stageMode: 'elimination' as const,
            })),
        ),
    ]

    const standings: Standing[] = individualStandings(
        finalGroupStandings.standings.map((entry, index) => ({
            entryId: entry.entry.id,
            name: entry.entry.name.trim(),
            rank: entry.rank ?? index + 1,
        })),
        finalGroupStandings.entries,
        qualificationStandings,
    )

    return {
        id,
        name: name.trim(),
        date,
        standings,
        qualificationStandings,
        matches,
    }
}

/**
 * KO standings rank teams ("A / B"), but the ranking must list individual players. Explodes each
 * team standing into its players (resolved from the KO group's entries, which carry the nested
 * player entries), giving every player the team's rank. Standings without team info stay as-is.
 */
export function explodeTeamStandings(teamStandings: Standing[], groupEntries: GroupEntry[]): Standing[] {
    const playersByTeam = new Map<string, { id: string; name: string }[]>()
    for (const entry of groupEntries) {
        const players = entry.entries ?? entry.players
        if (players && players.length > 0) {
            playersByTeam.set(entry.id, players)
        }
    }

    return teamStandings.flatMap((standing) => {
        const players = playersByTeam.get(standing.entryId)
        if (!players) {
            return [standing]
        }
        return players.map((player) => ({ entryId: player.id, name: player.name.trim(), rank: standing.rank }))
    })
}

/**
 * Builds the final individual ranking. Players in the qualification group who are absent from the
 * KO standings (odd player count, eliminated before the KO stage) still played the tournament:
 * they get the next free rank, ordered by their position in the qualification standings
 * (the closest available approximation of their relative placement).
 */
export function individualStandings(
    koTeamStandings: Standing[],
    koGroupEntries: GroupEntry[],
    qualificationStandings: QualificationStanding[],
): Standing[] {
    const exploded = explodeTeamStandings(koTeamStandings, koGroupEntries)
    const rankedIds = new Set(exploded.map((standing) => standing.entryId))
    const missing = qualificationStandings.filter((player) => !rankedIds.has(player.entryId))
    return [
        ...exploded,
        ...missing.map((player, index) => ({
            entryId: player.entryId,
            name: player.name,
            rank: exploded.length + 1 + index,
        })),
    ]
}
