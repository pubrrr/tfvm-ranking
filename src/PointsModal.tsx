import { type FC } from 'react'
import { getPointsForRank } from './ranking/points.ts'

const ROWS: { label: string; points: number }[] = [
    { label: '1', points: getPointsForRank(1, true) },
    { label: '2', points: getPointsForRank(2, true) },
    { label: '3', points: getPointsForRank(3, true) },
    { label: '4', points: getPointsForRank(4, true) },
    { label: '5–8', points: getPointsForRank(5, true) },
    { label: '9–12 (mit Achtelfinale)', points: getPointsForRank(9, true) },
    { label: '9–12 (ohne Achtelfinale)', points: getPointsForRank(9, false) },
    { label: 'ab 13', points: getPointsForRank(13, true) },
]

/** Modal explaining how the points and the season ranking work. */
export const PointsModal: FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
    return (
        <dialog className="modal" open={open}>
            <div className="modal-box">
                <h3 className="text-lg font-bold">So funktioniert die Rangliste</h3>

                <p className="mt-4 text-sm">Jedes TFVM DYP der Saison (montags) zählt für die Rangliste:</p>

                <div className="mt-2 max-w-xs">
                    <table className="table-sm table">
                        <thead>
                            <tr>
                                <th className="text-left">Platzierung</th>
                                <th className="text-right">Punkte</th>
                            </tr>
                        </thead>
                        <tbody>
                            {ROWS.map((row) => (
                                <tr key={row.label}>
                                    <td className="text-left">{row.label}</td>
                                    <td className="text-right">{row.points}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <p className="mt-4 text-sm">
                    Bei Gleichstand entscheidet der bessere Punkteschnitt. Die besten 20 Spieler der Saison
                    qualifizieren sich für das Saisonfinale. Das Finale selbst zählt nicht für die Rangliste.
                </p>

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
