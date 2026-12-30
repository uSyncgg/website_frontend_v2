import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { FaArrowDown, FaArrowUp, FaGripVertical, FaRandom } from 'react-icons/fa';
import { Bracket } from 'components/Bracket/Bracket';
import { eventBracketUrl } from 'routes/routePaths';
import { saveBracketDraft, publishBracket, signedUpEntrants, entrantsNeedingPlayers } from 'services/brackets';
import { SEEDING_METHODS, firstRoundByes } from 'utils/bracket';
import { GROUPS_DOUBLE_ELIM } from 'utils/bracketFormats';
import { useManagedEvent } from './ManageEvent';
import { entrantsById, isTeamEvent } from './hostShared';
import styles from './Host.module.css';

const SAVE_DELAY_MS = 400;
const CLOSES_SIGN_UPS = 'Saving the draft closes sign-ups and tells entrants. Continue?';
const MIN_PER_GROUP = 3;

// Why publishing a group stage would be refused for this many entrants: the server only publishes
// entrants that split evenly into groups of at least 3. Which entrant lands in which group is the
// server's (its draft preview); this only checks the counts.
const groupSplitWarnings = (event, count) => {
    const groups = event.format === GROUPS_DOUBLE_ELIM ? event.groupCount : null;
    if (!groups) return [];
    const warnings = [];
    if (count % groups !== 0) {
        warnings.push(
            `${count} entrants don't divide evenly into ${groups} groups. Add or remove entrants before publishing.`,
        );
    }
    const perGroup = Math.floor(count / groups);
    if (perGroup < MIN_PER_GROUP) {
        warnings.push(
            `Each group needs at least ${MIN_PER_GROUP} entrants: ${count} entrants only make ${perGroup} per group in ${groups} groups.`,
        );
    }
    return warnings;
};

// /host/events/:eventId/seeding - order the field, preview the bracket, then publish.
// The preview is the server's: each change to the order is saved as the draft (after a short
// pause) and the bracket that comes back is what's drawn. Only the host and admins see drafts.
// Saving the draft closes sign-ups, so while they're open nothing saves until the host confirms.
export const EventSeeding = () => {
    const event = useManagedEvent();
    const navigate = useNavigate();
    const byId = entrantsById(event);
    const [method, setMethod] = useState('registration');
    const [dragIndex, setDragIndex] = useState(null);
    const [overIndex, setOverIndex] = useState(null);
    const draft = event.bracket?.status === 'draft' ? event.bracket : null;

    // Pending teams (not enough players picked) sit out until their roster fills.
    const pool = signedUpEntrants(event);

    // Start from the saved draft when there is one, otherwise in sign-up order.
    const [order, setOrder] = useState(() =>
        draft ? draft.seeds.filter((id) => byId[id]) : SEEDING_METHODS.registration.sort(pool).map((e) => e.id),
    );

    // Keep the order in step with the pool if the entrants change.
    const poolIds = pool.map((e) => e.id);
    const seeds = [...order.filter((id) => poolIds.includes(id)), ...poolIds.filter((id) => !order.includes(id))];
    const seedKey = seeds.join(',');
    // The server refuses a draft with fewer seeds than the format needs, so there's no preview to wait for.
    const minimum = event.formatMinEntrants ?? 2;
    const tooFew = seeds.length < minimum;
    const groupWarnings = groupSplitWarnings(event, seeds.length);

    // Save the draft (and so refresh the preview) once the order settles.
    const saved = useRef(draft ? draft.seeds.join(',') : '');
    const live = !!event.bracket && event.bracket.status !== 'draft';
    const signUpsOpen = event.registrationOpen;
    useEffect(() => {
        if (tooFew || seedKey === saved.current || live || signUpsOpen) return undefined;
        const t = setTimeout(() => {
            saved.current = seedKey;
            saveBracketDraft(event.id, seedKey.split(','));
        }, SAVE_DELAY_MS);
        return () => clearTimeout(t);
    }, [seedKey, tooFew, event.id, live, signUpsOpen]);

    const applyMethod = (key) => {
        setMethod(key);
        setOrder(SEEDING_METHODS[key].sort(pool).map((e) => e.id));
    };

    const move = (from, to) => {
        if (to < 0 || to >= seeds.length) return;
        const next = [...seeds];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        setOrder(next);
        setMethod('manual');
    };

    if (live) {
        return (
            <div className={styles.emptyState}>
                <h2 className={styles.sectionTitle}>The bracket is already live</h2>
                <p className={styles.muted}>
                    Seeding is locked once a bracket is published. Reset the bracket from the Bracket tab to reseed.
                </p>
                <Link to={eventBracketUrl(event.id)} className={styles.secondaryBtn}>
                    Go to bracket
                </Link>
            </div>
        );
    }

    const preview = draft && draft.seeds.join(',') === seedKey ? draft.built : null;

    const saveDraft = async () => {
        if (signUpsOpen && !window.confirm(CLOSES_SIGN_UPS)) return false;
        saved.current = seedKey;
        return !!(await saveBracketDraft(event.id, seeds));
    };

    const publish = async () => {
        if (seedKey !== saved.current && !(await saveDraft())) return;
        if (await publishBracket(event.id)) navigate(eventBracketUrl(event.id));
    };

    return (
        <div className={styles.seedLayout}>
            <section className={styles.card}>
                <h2 className={styles.sectionTitle}>Seeding</h2>

                <div className={styles.optionGroup}>
                    <span className={styles.optionLabel}>Seed by</span>
                    <div className={styles.btnRow}>
                        {Object.entries(SEEDING_METHODS).map(([key, m]) => (
                            <button
                                key={key}
                                type="button"
                                className={`${styles.ghostBtn} ${styles.smallBtn} ${method === key ? styles.segmentActive : ''}`}
                                onClick={() => applyMethod(key)}
                            >
                                {key === 'random' && <FaRandom />} {m.label}
                            </button>
                        ))}
                    </div>
                    <p className={styles.fieldHint}>
                        {method === 'manual'
                            ? 'Manual order - drag players or use the arrows.'
                            : 'Drag players or use the arrows to fine-tune.'}
                        {method === 'random' && ' Click Random again to reshuffle.'}
                    </p>
                </div>

                {entrantsNeedingPlayers(event).length > 0 && (
                    <p className={styles.fieldHint}>
                        {entrantsNeedingPlayers(event)
                            .map((e) => e.name)
                            .join(', ')}{' '}
                        {entrantsNeedingPlayers(event).length > 1 ? 'need' : 'needs'} players and won't be seeded. If{' '}
                        {entrantsNeedingPlayers(event).length > 1 ? 'they are' : "it's"} still short when you publish,{' '}
                        {entrantsNeedingPlayers(event).length > 1 ? 'they' : 'it'} will be dropped from the event.
                    </p>
                )}

                <ol className={styles.seedList}>
                    {seeds.map((id, i) => (
                        <li
                            key={id}
                            draggable
                            onDragStart={() => setDragIndex(i)}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setOverIndex(i);
                            }}
                            onDragEnd={() => {
                                setDragIndex(null);
                                setOverIndex(null);
                            }}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (dragIndex !== null) move(dragIndex, i);
                                setDragIndex(null);
                                setOverIndex(null);
                            }}
                            className={`${styles.seedItem} ${dragIndex === i ? styles.seedItemDragging : ''} ${overIndex === i && dragIndex !== i ? styles.seedItemOver : ''}`}
                        >
                            <span className={styles.seedNum}>{i + 1}</span>
                            <FaGripVertical className={styles.grip} aria-hidden="true" />
                            <span className={styles.seedName}>{byId[id].name}</span>
                            <span className={styles.seedMoves}>
                                <button
                                    type="button"
                                    className={styles.iconBtn}
                                    disabled={i === 0}
                                    onClick={() => move(i, i - 1)}
                                    aria-label={`Move ${byId[id].name} up`}
                                >
                                    <FaArrowUp />
                                </button>
                                <button
                                    type="button"
                                    className={styles.iconBtn}
                                    disabled={i === seeds.length - 1}
                                    onClick={() => move(i, i + 1)}
                                    aria-label={`Move ${byId[id].name} down`}
                                >
                                    <FaArrowDown />
                                </button>
                            </span>
                        </li>
                    ))}
                </ol>
                {tooFew && (
                    <p className={styles.fieldError}>
                        You need at least {minimum} {isTeamEvent(event) ? 'teams' : 'players'} to build a bracket.
                    </p>
                )}
                {groupWarnings.map((warning) => (
                    <p key={warning} className={styles.fieldError} role="alert">
                        {warning}
                    </p>
                ))}
                {event.minEntrants != null && seeds.length < event.minEntrants && (
                    <p className={styles.fieldHint}>
                        This event needs at least {event.minEntrants} signed up before it can start.
                    </p>
                )}
            </section>

            <section className={styles.card}>
                <div className={styles.cardHeader}>
                    <div>
                        <h2 className={styles.sectionTitle}>Bracket preview</h2>
                        <p className={styles.muted} style={{ margin: '.25rem 0 0' }}>
                            {!preview &&
                                !tooFew &&
                                (signUpsOpen ? 'Save the draft to preview the bracket.' : 'Updating the preview…')}
                            {tooFew && `Needs at least ${minimum} entrants.`}
                            {preview &&
                                event.format === 'single_elim' &&
                                (firstRoundByes(preview)
                                    ? `${firstRoundByes(preview)} top seed${firstRoundByes(preview) > 1 ? 's get' : ' gets'} a first-round bye.`
                                    : 'No byes - the field fills the bracket.')}
                            {preview &&
                                event.format === 'round_robin' &&
                                `${preview.rounds.flat().length} matches over ${preview.rounds.length} rounds.`}
                            {preview &&
                                event.format === 'swiss' &&
                                `${preview.rounds.length} rounds. Each round after the first is paired by record once the last one is played.`}
                            {preview &&
                                event.format === GROUPS_DOUBLE_ELIM &&
                                `${preview.groups.length} groups, filled in snake order from the seeds. Each group plays a round robin.`}
                        </p>
                    </div>
                    <div className={styles.btnRow}>
                        {signUpsOpen && (
                            <button type="button" className={styles.secondaryBtn} disabled={tooFew} onClick={saveDraft}>
                                Save draft
                            </button>
                        )}
                        <button type="button" className={styles.primaryBtn} disabled={tooFew} onClick={publish}>
                            Publish bracket
                        </button>
                    </div>
                </div>
                <p className={styles.fieldHint}>
                    {signUpsOpen
                        ? 'Sign-ups are open: saving the draft closes them, and you can reopen them from the overview.'
                        : 'The order saves as a draft automatically.'}{' '}
                    Publishing rechecks who's signed up.
                </p>
                {preview && <Bracket format={event.format} built={preview} entrants={byId} />}
            </section>
        </div>
    );
};
