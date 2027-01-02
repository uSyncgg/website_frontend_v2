import { useId, useState, type FormEvent } from 'react';
import { useRead } from 'hooks/useRead';
import type { EntrantChange, EntrantRequests, EntrantSource, LanEntrant, LanEntrants } from 'services/lanBrackets';
import { getApiErrorMessage, getLoadErrorMessage } from 'utils/apiError';
import styles from './Host.module.css';
import listStyles from './LanEntrantList.module.css';

const SOURCE_LABELS: Record<EntrantSource, string> = {
    pass_order: 'Pass order',
    hand_added: 'Added by hand',
};

// Runs a change, which answers with the whole entrant list. Resolves whether it went through.
type Change = (request: () => Promise<LanEntrants>) => Promise<boolean>;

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
        <label className={listStyles.field}>
            Team name <input className={styles.input} value={name} onChange={(e) => onName(e.target.value)} />
        </label>
        {gamertags.map((gamertag, slot) => (
            <label key={slot} className={listStyles.field}>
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

const AddTeamForm = ({
    requests,
    teamSize,
    change,
}: {
    requests: EntrantRequests;
    teamSize: number;
    change: Change;
}) => {
    const [name, setName] = useState('');
    const [gamertags, setGamertags] = useState(() => slots([], teamSize));
    const [busy, setBusy] = useState(false);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setBusy(true);
        void change(() => requests.add({ name, gamertags: filled(gamertags) })).then((done) => {
            setBusy(false);
            if (!done) return;
            setName('');
            setGamertags(slots([], teamSize));
        });
    };

    return (
        <form aria-label="Add a team" onSubmit={submit} className={listStyles.fields}>
            <TeamFields name={name} gamertags={gamertags} onName={setName} onGamertags={setGamertags} />
            <button type="submit" className={`${styles.ghostBtn} ${styles.smallBtn}`} disabled={busy || !name.trim()}>
                Add team
            </button>
        </form>
    );
};

const EntrantRow = ({
    requests,
    entrant,
    teamSize,
    duplicateOf,
    locked,
    change,
}: {
    requests: EntrantRequests;
    entrant: LanEntrant;
    teamSize: number;
    duplicateOf: string | undefined;
    locked: boolean;
    change: Change;
}) => {
    // Every row has the same buttons, so each says which team it's for.
    const nameId = useId();
    const [editing, setEditing] = useState(false);
    const [name, setName] = useState(entrant.name);
    const [gamertags, setGamertags] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);

    const run = (request: () => Promise<LanEntrants>) => {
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
        const edit: EntrantChange = {};
        if (name.trim() !== entrant.name) edit.name = name.trim();
        if (!sameList(filled(gamertags), entrant.gamertags)) edit.gamertags = filled(gamertags);
        if (Object.keys(edit).length === 0) {
            setEditing(false);
            return;
        }
        void run(() => requests.change(entrant.id, edit)).then((done) => {
            if (done) setEditing(false);
        });
    };

    const boughtAs = entrant.purchased_name !== null && entrant.purchased_name !== entrant.name;

    return (
        <tr className={duplicateOf ? styles.tiedRow : undefined}>
            <th scope="row" className={listStyles.team}>
                <span id={nameId}>{entrant.name}</span>
                {boughtAs && <div className={styles.fieldHint}>Bought as: {entrant.purchased_name}</div>}
                {duplicateOf && <div className={styles.fieldError}>Possible duplicate of {duplicateOf}</div>}
            </th>
            <td>{SOURCE_LABELS[entrant.source]}</td>
            <td>
                {editing ? (
                    <form aria-label={`Edit ${entrant.name}`} onSubmit={save} className={listStyles.fields}>
                        <TeamFields name={name} gamertags={gamertags} onName={setName} onGamertags={setGamertags} />
                        <button
                            type="submit"
                            className={`${styles.ghostBtn} ${styles.smallBtn}`}
                            disabled={busy || !name.trim()}
                        >
                            Save
                        </button>
                        <button
                            type="button"
                            className={`${styles.ghostBtn} ${styles.smallBtn}`}
                            onClick={() => setEditing(false)}
                        >
                            Cancel
                        </button>
                    </form>
                ) : entrant.gamertags.length > 0 ? (
                    entrant.gamertags.join(', ')
                ) : (
                    'No gamertags'
                )}
            </td>
            <td>{entrant.excluded && <span>Excluded</span>}</td>
            {!locked && (
                <td className={listStyles.actions}>
                    {!editing && (
                        <button
                            type="button"
                            className={`${styles.ghostBtn} ${styles.smallBtn}`}
                            disabled={busy}
                            aria-describedby={nameId}
                            onClick={startEditing}
                        >
                            Edit
                        </button>
                    )}
                    {entrant.source === 'pass_order' ? (
                        <button
                            type="button"
                            className={`${styles.ghostBtn} ${styles.smallBtn}`}
                            disabled={busy}
                            aria-describedby={nameId}
                            onClick={() => void run(() => requests.change(entrant.id, { excluded: !entrant.excluded }))}
                        >
                            {entrant.excluded ? 'Include' : 'Exclude'}
                        </button>
                    ) : (
                        <button
                            type="button"
                            className={`${styles.ghostBtn} ${styles.smallBtn}`}
                            disabled={busy}
                            aria-describedby={nameId}
                            onClick={() => void run(() => requests.remove(entrant.id))}
                        >
                            Remove
                        </button>
                    )}
                </td>
            )}
        </tr>
    );
};

/**
 * The entrants of a listed LAN's bracket, which change while it's a draft. Loading them brings them in line with the
 * paid passes.
 *
 * `requests` has to be the same object between renders. `onChanged` runs after each change.
 */
export const LanEntrantList = ({ requests, onChanged }: { requests: EntrantRequests; onChanged?: () => void }) => {
    const { data, loading, error } = useRead(requests.load);
    // The list the last change answered with: newer than the one loaded.
    const [changed, setChanged] = useState<LanEntrants | null>(null);
    const [changeError, setChangeError] = useState('');
    const list = changed ?? data;

    if (!list) {
        if (loading) return <p>Loading entrants...</p>;
        return (
            <p role="alert" className={styles.fieldError}>
                {getLoadErrorMessage(error, 'Unable to load the entrants right now.')}
            </p>
        );
    }

    const change: Change = (request) => {
        setChangeError('');
        return request()
            .then((next) => {
                setChanged(next);
                onChanged?.();
                return true;
            })
            .catch((requestError: unknown) => {
                setChangeError(getApiErrorMessage(requestError));
                return false;
            });
    };

    const locked = list.status !== 'draft';
    const duplicates = new Map(
        list.possible_duplicates.map((duplicate) => [duplicate.entrant_id, duplicate.duplicate_of]),
    );

    return (
        <>
            {locked && <p>The bracket is published, so its entrants can't change.</p>}
            {changeError && (
                <p role="alert" className={styles.fieldError}>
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
                                    requests={requests}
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
            {!locked && <AddTeamForm requests={requests} teamSize={list.team_size} change={change} />}
        </>
    );
};
