import { useState, type FormEvent } from 'react';
import { useStaffPassEntrants } from 'hooks/useStaffPasses';
import {
    addStaffPassEntrant,
    changeStaffPassEntrant,
    removeStaffPassEntrant,
    type EntrantSource,
    type StaffPassEntrant,
    type StaffPassEntrantChange,
    type StaffPassEntrantsOut,
} from 'services/staffPasses';
import { getApiErrorMessage, getLoadErrorMessage } from 'utils/apiError';
import styles from './AdminAnalytics.module.css';
import orderStyles from './StaffPassOrders.module.css';

// The entrants of a listed LAN's bracket, on its staff pass page: every team with a paid
// competitor pass order plus teams staff added by hand. While the bracket is a draft, staff add
// teams by hand, edit any entrant, remove hand-added ones and exclude or include pass order ones.

const SOURCE_LABELS: Record<EntrantSource, string> = {
    pass_order: 'Pass order',
    hand_added: 'Added by hand',
};

// Runs a change, which answers with the whole entrant list. Resolves whether it went through.
type Change = (request: () => Promise<StaffPassEntrantsOut>) => Promise<boolean>;

const filled = (gamertags: string[]) => gamertags.map((gamertag) => gamertag.trim()).filter(Boolean);

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((value, i) => value === b[i]);

// A slot per player, and more if a pass order came with extra gamertags.
const slots = (gamertags: string[], teamSize: number) =>
    Array.from({ length: Math.max(teamSize, gamertags.length) }, (_, i) => gamertags[i] ?? '');

const TeamFields = ({
    name,
    gamertags,
    onName,
    onGamertags,
}: {
    name: string;
    gamertags: string[];
    onName: (name: string) => void;
    onGamertags: (gamertags: string[]) => void;
}) => (
    <>
        <label className={styles.filterLabel}>
            Team name <input className={styles.input} value={name} onChange={(e) => onName(e.target.value)} />
        </label>
        {gamertags.map((gamertag, slot) => (
            <label key={slot} className={styles.filterLabel}>
                Gamertag {slot + 1}{' '}
                <input
                    className={styles.input}
                    value={gamertag}
                    onChange={(e) =>
                        onGamertags(gamertags.map((value, other) => (other === slot ? e.target.value : value)))
                    }
                />
            </label>
        ))}
    </>
);

const AddTeamForm = ({ eventId, teamSize, change }: { eventId: string; teamSize: number; change: Change }) => {
    const [name, setName] = useState('');
    const [gamertags, setGamertags] = useState(() => slots([], teamSize));
    const [busy, setBusy] = useState(false);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setBusy(true);
        void change(() => addStaffPassEntrant(eventId, { name, gamertags: filled(gamertags) })).then((done) => {
            setBusy(false);
            if (!done) return;
            setName('');
            setGamertags(slots([], teamSize));
        });
    };

    return (
        <form aria-label="Add a team" onSubmit={submit} className={styles.filterRow}>
            <TeamFields name={name} gamertags={gamertags} onName={setName} onGamertags={setGamertags} />
            <button type="submit" className={styles.ghostButton} disabled={busy || !name.trim()}>
                Add team
            </button>
        </form>
    );
};

const EntrantRow = ({
    eventId,
    entrant,
    teamSize,
    duplicateOf,
    locked,
    change,
}: {
    eventId: string;
    entrant: StaffPassEntrant;
    teamSize: number;
    duplicateOf: string | undefined;
    locked: boolean;
    change: Change;
}) => {
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState(entrant.name);
    const [gamertags, setGamertags] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);

    const run = (request: () => Promise<StaffPassEntrantsOut>) => {
        setBusy(true);
        return change(request).then((done) => {
            setBusy(false);
            return done;
        });
    };

    const startEditing = () => {
        setName(entrant.name);
        setGamertags(slots(entrant.gamertags, teamSize));
        setEditing(true);
    };

    // Sends only what changed, so a pass order's extra gamertags survive a rename.
    const save = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const edit: StaffPassEntrantChange = {};
        if (name.trim() !== entrant.name) edit.name = name.trim();
        if (!sameList(filled(gamertags), entrant.gamertags)) edit.gamertags = filled(gamertags);
        if (Object.keys(edit).length === 0) {
            setEditing(false);
            return;
        }
        void run(() => changeStaffPassEntrant(eventId, entrant.id, edit)).then((done) => {
            if (done) setEditing(false);
        });
    };

    const boughtAs = entrant.purchased_name !== null && entrant.purchased_name !== entrant.name;

    return (
        <tr className={duplicateOf ? styles.rowAging : undefined}>
            <th scope="row" className={orderStyles.rowHeader}>
                {entrant.name}
                {boughtAs && <div className={styles.footnote}>Bought as: {entrant.purchased_name}</div>}
                {duplicateOf && <div className={styles.error}>Possible duplicate of {duplicateOf}</div>}
            </th>
            <td>{SOURCE_LABELS[entrant.source]}</td>
            <td>
                {editing ? (
                    <form aria-label={`Edit ${entrant.name}`} onSubmit={save} className={styles.filterRow}>
                        <TeamFields name={name} gamertags={gamertags} onName={setName} onGamertags={setGamertags} />
                        <button type="submit" className={styles.ghostButton} disabled={busy || !name.trim()}>
                            Save
                        </button>
                        <button type="button" className={styles.ghostButton} onClick={() => setEditing(false)}>
                            Cancel
                        </button>
                    </form>
                ) : entrant.gamertags.length > 0 ? (
                    entrant.gamertags.join(', ')
                ) : (
                    'No gamertags'
                )}
            </td>
            <td>{entrant.excluded && <span className={styles.status}>Excluded</span>}</td>
            {!locked && (
                <td className={orderStyles.nowrap}>
                    {!editing && (
                        <button type="button" className={styles.ghostButton} disabled={busy} onClick={startEditing}>
                            Edit
                        </button>
                    )}
                    {entrant.source === 'pass_order' ? (
                        <button
                            type="button"
                            className={styles.ghostButton}
                            disabled={busy}
                            onClick={() =>
                                void run(() =>
                                    changeStaffPassEntrant(eventId, entrant.id, { excluded: !entrant.excluded }),
                                )
                            }
                        >
                            {entrant.excluded ? 'Include' : 'Exclude'}
                        </button>
                    ) : (
                        <button
                            type="button"
                            className={styles.ghostButton}
                            disabled={busy}
                            onClick={() => void run(() => removeStaffPassEntrant(eventId, entrant.id))}
                        >
                            Remove
                        </button>
                    )}
                </td>
            )}
        </tr>
    );
};

const EntrantList = ({ eventId }: { eventId: string }) => {
    const { data, loading, error } = useStaffPassEntrants(eventId);
    // The list the last change answered with: newer than the one loaded.
    const [changed, setChanged] = useState<StaffPassEntrantsOut | null>(null);
    const [changeError, setChangeError] = useState('');
    const list = changed ?? data;

    if (!list) {
        if (loading) return <p>Loading entrants...</p>;
        return <p className={styles.error}>{getLoadErrorMessage(error, 'Unable to load the entrants right now.')}</p>;
    }

    const change: Change = (request) => {
        setChangeError('');
        return request()
            .then((next) => {
                setChanged(next);
                return true;
            })
            .catch((requestError: unknown) => {
                setChangeError(getApiErrorMessage(requestError));
                return false;
            });
    };

    const locked = list.bracket.status !== 'draft';
    const duplicates = new Map(
        (list.possible_duplicates ?? []).map((duplicate) => [duplicate.entrant_id, duplicate.duplicate_of]),
    );

    return (
        <>
            {locked && <p>The bracket is published, so its entrants can't change.</p>}
            {changeError && (
                <p role="alert" className={styles.error}>
                    {changeError}
                </p>
            )}
            {list.entrants.length === 0 ? (
                <p>No entrants yet. Teams appear here once their competitor pass order is paid.</p>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table} aria-label="Entrants">
                        <thead>
                            <tr>
                                <th scope="col">Team</th>
                                <th scope="col">Source</th>
                                <th scope="col">Gamertags</th>
                                <th scope="col">Status</th>
                                {!locked && <th scope="col">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {list.entrants.map((entrant) => (
                                <EntrantRow
                                    key={entrant.id}
                                    eventId={eventId}
                                    entrant={entrant}
                                    teamSize={list.team_size}
                                    duplicateOf={duplicates.get(entrant.id)}
                                    locked={locked}
                                    change={change}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {!locked && <AddTeamForm eventId={eventId} teamSize={list.team_size} change={change} />}
        </>
    );
};

export const StaffPassEntrants = ({ eventId }: { eventId: string }) => (
    <section className={styles.card} aria-label="Entrants">
        <div className={styles.cardHeader}>
            <div>
                <h2 className={styles.cardTitle}>Entrants</h2>
                <p className={styles.cardSubtitle}>
                    Paid competitor pass orders join automatically until the bracket is published. Add teams that paid
                    another way by hand, and exclude a no-show instead of refunding it.
                </p>
            </div>
        </div>
        <EntrantList eventId={eventId} />
    </section>
);
