import { type FC, Suspense, use, useState } from 'react'
import { availableSeasons, loadSeason } from './data.ts'
import { PlayerModal } from './PlayerModal.tsx'
import { PointsModal } from './PointsModal.tsx'
import { RankingTable } from './RankingTable.tsx'
import type { RankedPlayer } from './ranking/ranking.ts'
import { ThemeToggle } from './ThemeToggle.tsx'

const seasons = availableSeasons()

export const App: FC = () => {
    const [season, setSeason] = useState<string | null>(seasons[0] ?? null)
    const [filter, setFilter] = useState('')
    const [selectedPlayer, setSelectedPlayer] = useState<RankedPlayer | null>(null)
    const [showPoints, setShowPoints] = useState(false)

    return (
        <div className="mx-auto max-w-2xl p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold">TFVM Rangliste</h1>
                <div className="flex items-center">
                    <button
                        type="button"
                        className="btn btn-ghost btn-circle"
                        onClick={() => setShowPoints(true)}
                        aria-label="So funktioniert die Rangliste"
                    >
                        <span className="icon-[mdi--information-outline] size-6" />
                    </button>
                    <ThemeToggle />
                </div>
            </div>

            {seasons.length === 0 ? (
                <p className="text-base-content/60 py-8 text-center">Keine Saisons verfügbar.</p>
            ) : (
                season && (
                    <>
                        <div className="mb-4 flex gap-2">
                            <select
                                className="select w-32 shrink-0"
                                value={season}
                                onChange={(event) => setSeason(event.target.value)}
                                aria-label="Saison wählen"
                            >
                                {seasons.map((availableSeason) => (
                                    <option key={availableSeason} value={availableSeason}>
                                        Saison {availableSeason}
                                    </option>
                                ))}
                            </select>
                            <label className="input grow">
                                <span className="icon-[mdi--magnify] text-base-content/50 size-5" />
                                <input
                                    type="text"
                                    placeholder="Spieler filtern..."
                                    value={filter}
                                    onChange={(event) => setFilter(event.target.value)}
                                />
                                {filter.trim() !== '' && (
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-circle btn-sm"
                                        onClick={() => setFilter('')}
                                    >
                                        ✕
                                    </button>
                                )}
                            </label>
                        </div>

                        <Suspense fallback={<span className="loading loading-dots loading-md mx-auto block" />}>
                            <SeasonContent season={season} filter={filter} onSelectPlayer={setSelectedPlayer} />
                        </Suspense>
                    </>
                )
            )}

            <PlayerModal player={selectedPlayer} onClose={() => setSelectedPlayer(null)} />
            <PointsModal open={showPoints} onClose={() => setShowPoints(false)} />

            <footer className="text-base-content/60 border-base-300 mt-8 border-t pt-4 text-sm">
                <p>
                    Alte Saisons (bis 2026):{' '}
                    <a className="link" href="http://kickerstudio.de/" target="_blank" rel="noreferrer">
                        Kickerstudio
                    </a>
                </p>
                <p>
                    Live-Ergebnisse:{' '}
                    <a className="link" href="https://live.kickertool.de/tfvm" target="_blank" rel="noreferrer">
                        live.kickertool.de/tfvm
                    </a>
                </p>
            </footer>
        </div>
    )
}

interface SeasonContentProps {
    season: string
    filter: string
    onSelectPlayer: (player: RankedPlayer) => void
}

const SeasonContent: FC<SeasonContentProps> = ({ season, filter, onSelectPlayer }) => {
    const data = use(loadSeason(season))

    return (
        <>
            <p className="text-base-content/40 mb-2 text-xs">Stand: {data.updated}</p>
            <RankingTable tournaments={data.tournaments} filter={filter} onSelectPlayer={onSelectPlayer} />
        </>
    )
}
