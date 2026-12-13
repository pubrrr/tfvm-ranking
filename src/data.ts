import type { SeasonFile } from '../updateJob/resultType.ts'

const seasonModules = import.meta.glob<{ default: SeasonFile }>('../public/*.json')

/** Season names derived from the committed public/{season}.json files, newest first. */
export function availableSeasons(): string[] {
    return Object.keys(seasonModules)
        .map((file) => file.match(/\/([^/]+)\.json$/)?.[1])
        .filter((season): season is string => season !== undefined)
        .sort()
        .reverse()
}

const cache = new Map<string, Promise<SeasonFile>>()

export function loadSeason(season: string): Promise<SeasonFile> {
    let promise = cache.get(season)
    if (!promise) {
        const loader = seasonModules[`../public/${season}.json`]
        if (!loader) {
            return Promise.reject(new Error(`Saison ${season} nicht gefunden.`))
        }
        promise = loader().then((module) => module.default)
        cache.set(season, promise)
    }
    return promise
}
