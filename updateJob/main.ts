import * as fs from 'node:fs'
import path from 'node:path'
import { ApiError, getMatches, getStandings, getTournamentDetails, getTournaments } from './api.ts'
import { countsForSeason, isMonday, toLocalDate } from './dateFilter.ts'
import type { QualificationStanding, RawMatch, SeasonFile, Standing, TournamentResult } from './resultType.ts'
import { seasons } from './seasons.ts'

const MONSTER_DYP = 'monster_dyp'
const ELIMINATION = 'elimination'

const updated = new Date().toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
})

const tournaments = await getTournaments()
const finishedTournaments = tournaments.filter((tournament) => tournament.state === 'finished')
console.log(`Found ${tournaments.length} tournaments, ${finishedTournaments.length} finished.`)

for (const season of seasons) {
    const matching = finishedTournaments.filter((tournament) => {
        const localDate = toLocalDate(tournament.date)
        return isMonday(localDate) && countsForSeason(localDate, season)
    })
    console.log(
        `Season ${season.name}: ${matching.length} of ${finishedTournaments.length} finished tournaments match.`,
    )

    const results: TournamentResult[] = []
    for (const tournament of matching) {
        try {
            results.push(await fetchTournamentResult(tournament.id, tournament.name, toLocalDate(tournament.date)))
        } catch (error) {
            if (error instanceof ApiError && error.status === 404) {
                console.log(`Skipping tournament ${tournament.id}: not found (${error.code}).`)
                continue
            }
            throw error
        }
    }

    writeSeasonFile(season.name, results)
}

async function fetchTournamentResult(id: string, name: string, date: string): Promise<TournamentResult> {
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
        eliminationGroups.map(async (group) => ({ group, standings: await getStandings(id, group.id) })),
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

    const standings: Standing[] = finalGroupStandings.standings.map((entry, index) => ({
        entryId: entry.entry.id,
        name: entry.entry.name.trim(),
        rank: entry.rank ?? index + 1,
    }))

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

    return {
        id,
        name: name.trim(),
        date,
        standings,
        qualificationStandings,
        matches,
    }
}

function writeSeasonFile(seasonName: string, results: TournamentResult[]): void {
    const publicDir = path.join(process.cwd(), 'public')
    fs.mkdirSync(publicDir, { recursive: true })
    const file = path.join(publicDir, `${seasonName}.json`)

    if (fs.existsSync(file)) {
        const existing = JSON.parse(fs.readFileSync(file, 'utf8')) as SeasonFile
        if (JSON.stringify(existing.tournaments) === JSON.stringify(results)) {
            console.log(`Season ${seasonName}: no changes, keeping ${file}.`)
            return
        }
    }

    const seasonFile: SeasonFile = { updated, tournaments: results }
    fs.writeFileSync(file, `${JSON.stringify(seasonFile, null, 2)}\n`)
    console.log(`Season ${seasonName}: wrote ${file}.`)
}
