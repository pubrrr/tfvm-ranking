import { z } from 'zod'

export const tournamentsResponseSchema = z.array(
    z.looseObject({
        id: z.string(),
        name: z.string(),
        date: z.string(),
        state: z.string(),
        numPlayers: z.int(),
    }),
)

const groupSchema = z.looseObject({
    id: z.string(),
    name: z.string(),
    tournamentMode: z.string(),
    state: z.string(),
})

const stageSchema = z.looseObject({
    id: z.string(),
    state: z.string(),
    groups: z.array(groupSchema),
})

const disciplineSchema = z.looseObject({
    id: z.string(),
    name: z.string(),
    entryType: z.string(),
    stages: z.array(stageSchema),
})

export const tournamentDetailSchema = z.looseObject({
    id: z.string(),
    name: z.string(),
    state: z.string(),
    disciplines: z.array(disciplineSchema),
})

export const standingsSchema = z.array(
    z.looseObject({
        id: z.string(),
        entry: z.looseObject({
            id: z.string(),
            name: z.string(),
        }),
        rank: z.int().optional(),
        matches: z.number().optional(),
        goalsDiff: z.number().optional(),
        setsDiff: z.number().optional(),
        averageBh1: z.number().optional(),
        correctedPointsPerMatch: z.number().optional(),
    }),
)

const matchEntrySchema = z.looseObject({
    id: z.string(),
    name: z.string(),
    /** Teams have nested player entries; single-player matches may not. */
    players: z.array(z.looseObject({ id: z.string(), name: z.string() })).optional(),
    entries: z.array(z.looseObject({ id: z.string(), name: z.string() })).optional(),
})

export const matchesSchema = z.array(
    z.looseObject({
        id: z.string(),
        stageId: z.string(),
        groupId: z.string(),
        roundName: z.string().nullable().optional(),
        state: z.string(),
        entries: z.array(matchEntrySchema),
    }),
)

/** Entries of a group: individual players in the qualification group, teams (with nested player entries) in KO groups. */
export const groupEntriesSchema = z.array(
    z.looseObject({
        id: z.string(),
        name: z.string(),
        entries: z.array(z.looseObject({ id: z.string(), name: z.string() })).optional(),
        players: z.array(z.looseObject({ id: z.string(), name: z.string() })).optional(),
    }),
)
