import type { z } from 'zod'
import {
    groupEntriesSchema,
    matchesSchema,
    standingsSchema,
    tournamentDetailSchema,
    tournamentsResponseSchema,
} from './apiTypes.ts'

const API_URL = 'https://api.tournament.io/v1/public'

export class ApiError extends Error {
    readonly status: number
    readonly code: string

    constructor(status: number, code: string) {
        super(`API error ${status}: ${code}`)
        this.status = status
        this.code = code
    }
}

function authHeaders(): Record<string, string> {
    const token = process.env.API_TOKEN
    if (!token) {
        throw new Error('API_TOKEN environment variable is not set.')
    }
    return { Authorization: `Bearer ${token}` }
}

async function fetchParsed<T extends z.ZodType>(path: string, schema: T): Promise<z.output<T>> {
    const response = await fetch(`${API_URL}${path}`, { headers: authHeaders() })
    if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { code?: string } | null
        throw new ApiError(response.status, body?.code ?? 'UNKNOWN')
    }
    return schema.parse(await response.json())
}

export async function getTournaments() {
    return fetchParsed('/tournaments?limit=100', tournamentsResponseSchema)
}

export async function getTournamentDetails(tournamentId: string) {
    return fetchParsed(`/tournaments/${tournamentId}`, tournamentDetailSchema)
}

export async function getStandings(tournamentId: string, groupId: string) {
    return fetchParsed(`/tournaments/${tournamentId}/groups/${groupId}/standings`, standingsSchema)
}

export async function getMatches(tournamentId: string, groupId: string) {
    return fetchParsed(`/tournaments/${tournamentId}/groups/${groupId}/matches`, matchesSchema)
}

export async function getGroupEntries(tournamentId: string, groupId: string) {
    return fetchParsed(`/tournaments/${tournamentId}/group/${groupId}/entries`, groupEntriesSchema)
}
