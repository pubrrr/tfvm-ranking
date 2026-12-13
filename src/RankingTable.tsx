import { type FC, useMemo, useState } from 'react'
import type { TournamentResult } from '../updateJob/resultType.ts'
import { type RankedPlayer, computeSeasonRanking } from './ranking/ranking.ts'

type SortKey = 'rank' | 'name' | 'points' | 'participationCount' | 'average'

const DEFAULT_DIRECTION: Record<SortKey, 'asc' | 'desc'> = {
    rank: 'asc',
    name: 'asc',
    points: 'desc',
    participationCount: 'asc',
    average: 'desc',
}

const HEADERS: { key: SortKey; label: string; align: string }[] = [
    { key: 'rank', label: 'Platz', align: 'text-right' },
    { key: 'name', label: 'Spieler', align: 'text-left' },
    { key: 'points', label: 'Punkte', align: 'text-right' },
    { key: 'participationCount', label: '#', align: 'text-right' },
    { key: 'average', label: '⌀', align: 'text-right' },
]

interface RankingTableProps {
    tournaments: TournamentResult[]
    filter: string
    onSelectPlayer: (player: RankedPlayer) => void
}

export const RankingTable: FC<RankingTableProps> = ({ tournaments, filter, onSelectPlayer }) => {
    const ranking = useMemo(() => computeSeasonRanking(tournaments), [tournaments])
    const [sortKey, setSortKey] = useState<SortKey>('rank')
    const [direction, setDirection] = useState<'asc' | 'desc'>('asc')

    const changeSort = (key: SortKey) => {
        if (key === sortKey) {
            setDirection(direction === 'asc' ? 'desc' : 'asc')
        } else {
            setSortKey(key)
            setDirection(DEFAULT_DIRECTION[key])
        }
    }

    const normalizedFilter = filter.trim().toLowerCase()
    const rows = ranking
        .filter((player) => player.name.toLowerCase().includes(normalizedFilter))
        .toSorted((a, b) => {
            const result = compareByKey(a, b, sortKey)
            return direction === 'asc' ? result : -result
        })

    if (ranking.length === 0) {
        return <p className="text-base-content/60 py-8 text-center">Noch keine Turniere in dieser Saison.</p>
    }

    return (
        <div className="overflow-x-auto">
            <table className="table-sm table">
                <thead>
                    <tr>
                        {HEADERS.map((header) => (
                            <th
                                key={header.key}
                                className={`cursor-pointer select-none ${header.align}`}
                                onClick={() => changeSort(header.key)}
                                title="Sortieren"
                            >
                                {header.label}
                                {sortKey === header.key && (direction === 'asc' ? ' ▲' : ' ▼')}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((player) => (
                        <tr
                            key={player.entryId}
                            className="hover:bg-base-200 cursor-pointer"
                            onClick={() => onSelectPlayer(player)}
                        >
                            <td className="text-right font-bold">{player.rank}</td>
                            <td className="text-left">
                                {player.name}
                                {player.qualifiesForFinal && (
                                    <span
                                        className="badge badge-primary badge-sm ml-2 align-middle"
                                        title="Qualifiziert für das Saisonfinale"
                                    >
                                        TOP 20
                                    </span>
                                )}
                            </td>
                            <td className="text-right">{player.points}</td>
                            <td className="text-right">{player.participationCount}</td>
                            <td className="text-right">{formatAverage(player.average)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

function compareByKey(a: RankedPlayer, b: RankedPlayer, key: SortKey): number {
    switch (key) {
        case 'rank':
            return a.rank - b.rank
        case 'name':
            return a.name.localeCompare(b.name, 'de')
        case 'points':
            return b.points - a.points
        case 'participationCount':
            return a.participationCount - b.participationCount
        case 'average':
            return b.average - a.average
    }
}

function formatAverage(average: number): string {
    return average.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}
