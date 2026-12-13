import { type FC } from 'react'
import type { RankedPlayer } from './ranking/ranking.ts'

interface PlayerModalProps {
    player: RankedPlayer | null
    onClose: () => void
}

/** Modal with a player's per-tournament history (date, placement, points) and totals. */
export const PlayerModal: FC<PlayerModalProps> = ({ player, onClose }) => {
    return (
        <dialog className="modal" open={player !== null}>
            <div className="modal-box">
                {player && (
                    <>
                        <h3 className="text-lg font-bold">{player.name}</h3>
                        <p className="text-base-content/70 mb-4 text-sm">
                            {player.points} Punkte · {player.participationCount} Teilnahmen · ⌀{' '}
                            {formatAverage(player.average)}
                            {player.qualifiesForFinal && (
                                <span className="badge badge-primary badge-sm ml-2 align-middle">TOP 20</span>
                            )}
                        </p>
                        <table className="table-sm table">
                            <thead>
                                <tr>
                                    <th className="text-left">Datum</th>
                                    <th className="text-right">Platz</th>
                                    <th className="text-right">Punkte</th>
                                </tr>
                            </thead>
                            <tbody>
                                {player.history.map((entry) => (
                                    <tr key={entry.tournamentId}>
                                        <td className="text-left">{formatDate(entry.date)}</td>
                                        <td className="text-right">{entry.rank}</td>
                                        <td className="text-right">{entry.points}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </>
                )}
                <div className="modal-action">
                    <button type="button" className="btn" onClick={onClose}>
                        Schließen
                    </button>
                </div>
            </div>
            <form method="dialog" className="modal-backdrop">
                <button type="button" onClick={onClose} aria-label="Schließen">
                    close
                </button>
            </form>
        </dialog>
    )
}

function formatDate(date: string): string {
    const [year, month, day] = date.split('-')
    return `${day}.${month}.${year}`
}

function formatAverage(average: number): string {
    return average.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}
