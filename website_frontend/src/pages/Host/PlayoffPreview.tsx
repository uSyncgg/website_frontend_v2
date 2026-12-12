import { useEffect, useState } from 'react';
import { Modal } from './hostShared';
import {
    getStaffPlayoffPreview,
    type StaffPlayoffGroup,
    type StaffPlayoffPreviewOut,
    type StaffPlayoffTie,
} from 'services/staffPasses';
import { getApiErrorMessage } from 'utils/apiError';
import { ordinal } from 'utils/placement';
import styles from './Host.module.css';

// Groups + Double Elimination on a listed LAN's play page: once every group match has a result, uSync staff open the
// proposed playoff seeding (read-only for now), with every tie the rules can't break highlighted.

type Names = Record<string, { name: string } | undefined>;

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

const listed = (names: string[]) =>
    names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

const tieText = (tie: StaffPlayoffTie, nameOf: (id: string) => string) => {
    const who = listed(tie.entrants.map(nameOf));
    return tie.group === null
        ? `${who} are tied for ${ordinal(tie.place)} across groups.`
        : `Group ${tie.group}: ${who} are tied for ${ordinal(tie.place)}.`;
};

const FinalStandings = ({ group, nameOf }: { group: StaffPlayoffGroup; nameOf: (id: string) => string }) => (
    <div className={styles.tableWrap}>
        <table className={styles.table} aria-label={`Group ${group.name} final standings`}>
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
                {group.standings.map((row) => (
                    <tr key={row.id} className={row.tied ? styles.tiedRow : undefined}>
                        <td>{`${row.tied ? 'T' : ''}${row.place}`}</td>
                        <td>{nameOf(row.id)}</td>
                        <td>{row.wins}</td>
                        <td>{row.losses}</td>
                        <td>{signed(row.diff)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

const Seeds = ({
    label,
    seeds,
    tied,
    nameOf,
}: {
    label: string;
    seeds: string[];
    tied: Set<string>;
    nameOf: (id: string) => string;
}) => (
    <>
        <h4 className={styles.sectionTitle}>{label}</h4>
        <ol className={styles.seedList} aria-label={`${label} seeds`}>
            {seeds.map((id, index) => (
                <li key={id} className={tied.has(id) ? styles.tiedRow : undefined}>
                    <span className={styles.muted}>{index + 1}</span>
                    <span>{nameOf(id)}</span>
                    {tied.has(id) && <span className={styles.tiedBadge}>Tied</span>}
                </li>
            ))}
        </ol>
    </>
);

const PreviewDialog = ({ eventId, entrants, onClose }: { eventId: string; entrants: Names; onClose: () => void }) => {
    const [preview, setPreview] = useState<StaffPlayoffPreviewOut | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        getStaffPlayoffPreview(eventId)
            .then((loaded) => {
                if (!cancelled) setPreview(loaded);
            })
            .catch((requestError: unknown) => {
                if (!cancelled) setError(getApiErrorMessage(requestError));
            });
        return () => {
            cancelled = true;
        };
    }, [eventId]);

    const nameOf = (id: string) => entrants[id]?.name ?? 'Unknown entrant';
    const tied = new Set(preview?.ties.flatMap((tie) => tie.entrants) ?? []);

    return (
        <Modal title="Playoff preview" onClose={onClose}>
            {error && (
                <p role="alert" className={styles.fieldError}>
                    {error}
                </p>
            )}
            {!preview && !error && <p className={styles.fieldHint}>Working out the playoff seeding…</p>}
            {preview && (
                <>
                    {preview.groups.map((group) => (
                        <FinalStandings key={group.name} group={group} nameOf={nameOf} />
                    ))}
                    <Seeds label="Winners bracket" seeds={preview.winners} tied={tied} nameOf={nameOf} />
                    <Seeds label="Losers bracket" seeds={preview.losers} tied={tied} nameOf={nameOf} />
                    {preview.ties.length > 0 && (
                        <>
                            <h4 className={styles.sectionTitle}>Ties to settle</h4>
                            <ul className={styles.seedList} aria-label="Ties to settle">
                                {preview.ties.map((tie) => (
                                    <li key={`${tie.group ?? ''}-${tie.place}-${tie.entrants.join()}`}>
                                        {tieText(tie, nameOf)}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </>
            )}
            <div className={styles.formActions}>
                <button type="button" className={styles.ghostBtn} onClick={onClose}>
                    Done
                </button>
            </div>
        </Modal>
    );
};

export const PlayoffPreview = ({
    eventId,
    entrants,
    groupStageDone,
}: {
    eventId: string;
    entrants: Names;
    groupStageDone: boolean;
}) => {
    const [open, setOpen] = useState(false);
    return (
        <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Playoff bracket</h2>
            <button
                type="button"
                className={styles.primaryBtn}
                disabled={!groupStageDone}
                onClick={() => setOpen(true)}
            >
                Build playoff bracket
            </button>
            {!groupStageDone && <p className={styles.fieldHint}>Every group match needs a result first.</p>}
            {open && <PreviewDialog eventId={eventId} entrants={entrants} onClose={() => setOpen(false)} />}
        </section>
    );
};
