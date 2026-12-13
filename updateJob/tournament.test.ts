import { describe, expect, it } from 'vitest'
import type { GroupEntry, Standing } from './resultType.ts'
import { explodeTeamStandings } from './tournament.ts'

function teamEntry(teamId: string, players: { id: string; name: string }[]): GroupEntry {
    return { id: teamId, name: players.map((p) => p.name).join(' / '), entries: players }
}

describe('explodeTeamStandings', () => {
    it('splits team standings into individual players with the team rank', () => {
        const teamStandings: Standing[] = [
            { entryId: 't1', name: 'Anna / Berta', rank: 1 },
            { entryId: 't2', name: 'Cleo / Dora', rank: 2 },
        ]
        const groupEntries = [
            teamEntry('t1', [
                { id: 'p-anna', name: 'Anna' },
                { id: 'p-berta', name: 'Berta' },
            ]),
            teamEntry('t2', [
                { id: 'p-cleo', name: 'Cleo' },
                { id: 'p-dora', name: 'Dora' },
            ]),
        ]
        expect(explodeTeamStandings(teamStandings, groupEntries)).toEqual([
            { entryId: 'p-anna', name: 'Anna', rank: 1 },
            { entryId: 'p-berta', name: 'Berta', rank: 1 },
            { entryId: 'p-cleo', name: 'Cleo', rank: 2 },
            { entryId: 'p-dora', name: 'Dora', rank: 2 },
        ])
    })

    it('keeps standings without team info in the group entries unchanged', () => {
        const teamStandings: Standing[] = [{ entryId: 'solo', name: 'Anna', rank: 3 }]
        expect(explodeTeamStandings(teamStandings, [])).toEqual([{ entryId: 'solo', name: 'Anna', rank: 3 }])
    })

    it('uses the nested player name, not the team display name', () => {
        const teamStandings: Standing[] = [{ entryId: 't1', name: 'Anna / Berta', rank: 5 }]
        const groupEntries = [
            teamEntry('t1', [
                { id: 'p-anna', name: 'Anna  ' },
                { id: 'p-berta', name: 'Berta' },
            ]),
        ]
        const result = explodeTeamStandings(teamStandings, groupEntries)
        expect(result.map((player) => player.name)).toEqual(['Anna', 'Berta'])
    })

    it('also accepts the `players` nesting variant', () => {
        const teamStandings: Standing[] = [{ entryId: 't1', name: 'Anna / Berta', rank: 1 }]
        const groupEntries: GroupEntry[] = [
            {
                id: 't1',
                name: 'Anna / Berta',
                players: [
                    { id: 'p-anna', name: 'Anna' },
                    { id: 'p-berta', name: 'Berta' },
                ],
            },
        ]
        expect(explodeTeamStandings(teamStandings, groupEntries)).toEqual([
            { entryId: 'p-anna', name: 'Anna', rank: 1 },
            { entryId: 'p-berta', name: 'Berta', rank: 1 },
        ])
    })
})
