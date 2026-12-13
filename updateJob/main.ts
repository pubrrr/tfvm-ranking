import * as fs from 'node:fs'
import path from 'node:path'
import { ApiError, getTournaments } from './api.ts'
import { countsForSeason, isMonday, toLocalDate } from './dateFilter.ts'
import type { SeasonFile, TournamentResult } from './resultType.ts'
import { seasons } from './seasons.ts'
import { fetchTournamentResult } from './tournament.ts'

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
