import styles from './Bracket.module.css';

// One entrant's line in its group's standings, as the server ranked it (`diff` is maps won minus maps lost).
export interface GroupStandingsRow {
    id: string;
    place: number;
    played: number;
    wins: number;
    losses: number;
    diff: number;
    tied: boolean;
}

export const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

// A group's standings as the server ranked them. Entrants the tiebreakers can't split share a place and are marked
// "T" for staff to settle; before any result nobody is ranked.
export const GroupStandingsTable = ({
    label,
    standings,
    nameOf,
}: {
    label: string;
    standings: GroupStandingsRow[];
    nameOf: (id: string) => string | undefined;
}) => {
    const started = standings.some((row) => row.played > 0);
    const placeOf = (row: GroupStandingsRow) => (!started ? '–' : `${row.tied ? 'T' : ''}${row.place}`);
    return (
        <div className={styles.tableWrap}>
            <table className={styles.standings} aria-label={label}>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Entrant</th>
                        <th>W</th>
                        <th>L</th>
                        <th>+/-</th>
                    </tr>
                </thead>
                <tbody>
                    {standings.map((row) => (
                        <tr key={row.id} className={started && row.tied ? styles.tiedRow : undefined}>
                            <td>{placeOf(row)}</td>
                            <td>{nameOf(row.id)}</td>
                            <td>{row.wins}</td>
                            <td>{row.losses}</td>
                            <td>{signed(row.diff)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {started && standings.some((row) => row.tied) && (
                <p className={styles.tieNote}>T: tied, not yet settled.</p>
            )}
        </div>
    );
};
