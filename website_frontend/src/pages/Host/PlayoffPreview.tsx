import { useEffect, useState } from 'react';
import { FaArrowDown, FaArrowUp } from 'react-icons/fa';
import { Modal } from './hostShared';
import { showEvent } from 'services/brackets';
import {
    buildStaffPlayoff,
    getStaffPlayoffPreview,
    resetStaffPlayoff,
    type StaffPlayoffGroup,
    type StaffPlayoffPreviewOut,
    type StaffPlayoffTie,
} from 'services/staffPasses';
import { getApiErrorMessage } from 'utils/apiError';
import { ordinal } from 'utils/placement';
import styles from './Host.module.css';

// Groups + Double Elimination on a listed LAN's play page: once every group match has a result, uSync staff open the
// proposed playoff seeding, with every tie the rules can't break highlighted, settle the ties by moving tied entrants
// among the seeds their tie holds, and confirm. The backend then builds the double elimination bracket from it.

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

// Ties sharing an entrant settle as one: each entrant's set of entrants it may swap seeds with (itself if untied).
const tiedWith = (ties: StaffPlayoffTie[]) => {
    const sets = new Map<string, Set<string>>();
    for (const tie of ties) {
        const merged = new Set(tie.entrants.flatMap((id) => [...(sets.get(id) ?? [id])]));
        merged.forEach((id) => sets.set(id, merged));
    }
    return sets;
};

// Winners then losers seeds as one list, so a tie spanning both sides can trade places across them.
type Seeding = { winners: string[]; losers: string[] };
const asList = ({ winners, losers }: Seeding) => [...winners, ...losers];
const fromList = (list: string[], winnersCount: number): Seeding => ({
    winners: list.slice(0, winnersCount),
    losers: list.slice(winnersCount),
});

// The position of the nearest entrant before (step -1) or after (step 1) `index` in the same tie, or -1.
const nextInTie = (list: string[], index: number, step: 1 | -1, sets: Map<string, Set<string>>) => {
    const tie = sets.get(list[index]);
    for (let i = index + step; i >= 0 && i < list.length; i += step) {
        if (tie?.has(list[i])) return i;
    }
    return -1;
};

const seedPlacement = (size: number) => {
    let order = [1];
    while (order.length < size) {
        const total = order.length * 2 + 1;
        order = order.flatMap((seed) => [seed, total - seed]);
    }
    return order;
};

// Winners round 1 pairs of entrants from the same group, as the backend lays the seeds out (1 v 8, 4 v 5, ...). Staff
// may still confirm such a seeding: this only warns.
const sameGroupMeetings = (winners: string[], groupOf: Map<string, string>) => {
    let size = 2;
    while (size < winners.length) size *= 2;
    const placement = seedPlacement(size);
    const meetings: { a: string; b: string; group: string }[] = [];
    for (let i = 0; i < placement.length; i += 2) {
        const a = winners[placement[i] - 1];
        const b = winners[placement[i + 1] - 1];
        const group = a && groupOf.get(a);
        if (a && b && group && group === groupOf.get(b)) meetings.push({ a, b, group });
    }
    return meetings;
};

const Seeds = ({
    label,
    seeds,
    offset,
    list,
    sets,
    nameOf,
    onMove,
}: {
    label: string;
    seeds: string[];
    offset: number;
    list: string[];
    sets: Map<string, Set<string>>;
    nameOf: (id: string) => string;
    onMove: (from: number, to: number) => void;
}) => (
    <>
        <h4 className={styles.sectionTitle}>{label}</h4>
        <ol className={styles.seedList} aria-label={`${label} seeds`}>
            {seeds.map((id, index) => {
                const tied = (sets.get(id)?.size ?? 0) > 1;
                const at = offset + index;
                const up = nextInTie(list, at, -1, sets);
                const down = nextInTie(list, at, 1, sets);
                return (
                    <li key={id} className={tied ? styles.tiedRow : undefined}>
                        <span className={styles.muted}>{index + 1}</span>
                        <span>{nameOf(id)}</span>
                        {tied && <span className={styles.tiedBadge}>Tied</span>}
                        {tied && (
                            <span className={styles.seedMoves}>
                                <button
                                    type="button"
                                    className={styles.iconBtn}
                                    aria-label={`Move ${nameOf(id)} up`}
                                    disabled={up < 0}
                                    onClick={() => onMove(at, up)}
                                >
                                    <FaArrowUp />
                                </button>
                                <button
                                    type="button"
                                    className={styles.iconBtn}
                                    aria-label={`Move ${nameOf(id)} down`}
                                    disabled={down < 0}
                                    onClick={() => onMove(at, down)}
                                >
                                    <FaArrowDown />
                                </button>
                            </span>
                        )}
                    </li>
                );
            })}
        </ol>
    </>
);

const PreviewDialog = ({ eventId, entrants, onClose }: { eventId: string; entrants: Names; onClose: () => void }) => {
    const [preview, setPreview] = useState<StaffPlayoffPreviewOut | null>(null);
    const [seeding, setSeeding] = useState<Seeding | null>(null);
    const [error, setError] = useState('');
    const [building, setBuilding] = useState(false);

    useEffect(() => {
        let cancelled = false;
        getStaffPlayoffPreview(eventId)
            .then((loaded) => {
                if (cancelled) return;
                setPreview(loaded);
                setSeeding({ winners: loaded.winners, losers: loaded.losers });
            })
            .catch((requestError: unknown) => {
                if (!cancelled) setError(getApiErrorMessage(requestError));
            });
        return () => {
            cancelled = true;
        };
    }, [eventId]);

    const nameOf = (id: string) => entrants[id]?.name ?? 'Unknown entrant';
    const sets = tiedWith(preview?.ties ?? []);
    const list = seeding ? asList(seeding) : [];
    const groupOf = new Map(
        (preview?.groups ?? []).flatMap((group) => group.standings.map((row) => [row.id, group.name] as const)),
    );
    const meetings = seeding ? sameGroupMeetings(seeding.winners, groupOf) : [];

    const move = (from: number, to: number) => {
        if (!seeding) return;
        const next = [...list];
        [next[from], next[to]] = [next[to], next[from]];
        setSeeding(fromList(next, seeding.winners.length));
    };

    const confirm = () => {
        if (!seeding) return;
        setBuilding(true);
        setError('');
        buildStaffPlayoff(eventId, seeding)
            .then((event) => {
                showEvent(event);
                onClose();
            })
            .catch((requestError: unknown) => {
                setError(getApiErrorMessage(requestError));
                setBuilding(false);
            });
    };

    return (
        <Modal title="Playoff preview" onClose={onClose}>
            {error && (
                <p role="alert" className={styles.fieldError}>
                    {error}
                </p>
            )}
            {!preview && !error && <p className={styles.fieldHint}>Working out the playoff seeding…</p>}
            {preview && seeding && (
                <>
                    {preview.groups.map((group) => (
                        <FinalStandings key={group.name} group={group} nameOf={nameOf} />
                    ))}
                    <Seeds
                        label="Winners bracket"
                        seeds={seeding.winners}
                        offset={0}
                        list={list}
                        sets={sets}
                        nameOf={nameOf}
                        onMove={move}
                    />
                    <Seeds
                        label="Losers bracket"
                        seeds={seeding.losers}
                        offset={seeding.winners.length}
                        list={list}
                        sets={sets}
                        nameOf={nameOf}
                        onMove={move}
                    />
                    {meetings.map(({ a, b, group }) => (
                        <p key={`${a}-${b}`} className={styles.fieldError}>
                            {`${nameOf(a)} and ${nameOf(b)} (group ${group}) meet in winners round 1.`}
                        </p>
                    ))}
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
                    Cancel
                </button>
                {seeding && (
                    <button type="button" className={styles.primaryBtn} disabled={building} onClick={confirm}>
                        Confirm seeding
                    </button>
                )}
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

// Once the playoff bracket is built, group results are locked. Staff reset it (seeding and matches) to correct one, until
// a playoff match has a result.
export const ResetPlayoff = ({ eventId }: { eventId: string }) => {
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');

    const reset = () => {
        if (!window.confirm('Reset the playoff bracket? Its seeding and matches are thrown away.')) return;
        setWorking(true);
        setError('');
        resetStaffPlayoff(eventId)
            .then((event) => showEvent(event))
            .catch((requestError: unknown) => {
                setError(getApiErrorMessage(requestError));
                setWorking(false);
            });
    };

    return (
        <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Playoff bracket</h2>
            <p className={styles.fieldHint}>
                Group results are locked while the playoff bracket is built. Reset it to change one, before any playoff
                match has a result.
            </p>
            <button type="button" className={styles.ghostBtn} disabled={working} onClick={reset}>
                Reset playoff bracket
            </button>
            {error && (
                <p role="alert" className={styles.fieldError}>
                    {error}
                </p>
            )}
        </section>
    );
};
