export interface Standing {
    entryId: string
    name: string
    rank: number
}

/** Stats of the qualification (monster_dyp) group — kept for future features (Elo), not needed for v1 ranking. */
export interface QualificationStanding {
    entryId: string
    name: string
    matches?: number
    goalsDiff?: number
    setsDiff?: number
    averageBh1?: number
    correctedPointsPerMatch?: number
}

/** Raw group match as returned by the API, plus `stageMode` so the client can tell qualification and KO matches apart. */
export interface RawMatch {
    id: string
    stageId: string
    groupId: string
    roundName: string | null
    state: string
    stageMode: 'qualification' | 'elimination'
    entries: {
        id: string
        name: string
        players?: { id: string; name: string }[]
        entries?: { id: string; name: string }[]
    }[]
    [key: string]: unknown
}

/** An entry of a group: an individual player in the qualification group, a team (with nested player entries) in KO groups. */
export interface GroupEntry {
    id: string
    name: string
    entries?: { id: string; name: string }[]
    players?: { id: string; name: string }[]
}

export interface TournamentResult {
    id: string
    name: string
    /** Local (Europe/Berlin) date, YYYY-MM-DD. */
    date: string
    /** Final tournament ranking (rank 1..N), taken from the elimination group standings. */
    standings: Standing[]
    qualificationStandings: QualificationStanding[]
    matches: RawMatch[]
}

export interface SeasonFile {
    /** e.g. "13.12.2026, 20:15" */
    updated: string
    tournaments: TournamentResult[]
}
