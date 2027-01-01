import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { FaUndo } from 'react-icons/fa';
import { Bracket, ReportMatchDialog } from 'components/Bracket/Bracket';
import { DismissibleError } from 'components/DismissibleError/DismissibleError';
import {
    publishBracket,
    resetBracket,
    resetPublishedBracket,
    ruleOnMatch,
    getDecisions,
    revertDecision,
    matchState,
    matchView,
} from 'services/brackets';
import { bracketUrl, eventIssueQueueUrl, eventSeedingUrl } from 'routes/routePaths';
import { LOCKED_GROUP_RESULT, allMatches, groupResultLocked } from 'utils/bracket';
import { isListedLan } from 'utils/hostEvents';
import { DeleteLanBracket } from './DeleteLanBracket';
import { useManagedEvent } from './ManageEvent';
import { PlayoffControls } from './PlayoffPreview';
import { entrantsById } from './hostShared';
import styles from './Host.module.css';

const ACTION_LABELS = {
    award: 'Result awarded',
    forfeit: 'Forfeit awarded',
    clear: 'Result cleared',
    uphold: 'Result upheld',
    revert: 'Decision reverted',
};

// /host/events/:eventId/bracket - publish the draft, then run the event: rule on matches (award
// a result or a forfeit, clear a match, uphold a disputed result) and revert decisions. Issues
// raised by players come in through the Queue tab.
export const EventBracket = () => {
    const event = useManagedEvent();
    const [selectedId, setSelectedId] = useState(null);
    const [decisions, setDecisions] = useState([]);
    // Held here, not in the shared bracket error store, because the match dialog covers the page-top
    // banner: a failed ruling has to show where the host is looking.
    const [ruleError, setRuleError] = useState('');
    // Kept with its decision's id: the page-top banner is too far from the row for the host to tie
    // the error to the revert.
    const [revertError, setRevertError] = useState(null);
    // One request at a time: a second click would send a duplicate ruling or revert.
    const [rulingPending, setRulingPending] = useState(false);
    const [revertPending, setRevertPending] = useState(false);
    const live = event.bracket && event.bracket.status !== 'draft';
    const progressKey = event.bracket?.built?.progress?.done;

    useEffect(() => {
        if (!live) return;
        getDecisions(event.id)
            .then(setDecisions)
            .catch(() => {});
    }, [event.id, live, progressKey, event.bracket?.matches]);

    const hasResult = !!live && Object.values(event.bracket.matches).some((match) => match.state === 'complete');

    if (!event.bracket) {
        return (
            <div className={styles.emptyState}>
                <h2 className={styles.sectionTitle}>No bracket yet</h2>
                <p className={styles.muted}>Set the seeding order to generate the bracket.</p>
                <div className={styles.btnRow} style={{ justifyContent: 'center' }}>
                    <Link to={eventSeedingUrl(event.id)} className={styles.primaryBtn}>
                        Set seeding
                    </Link>
                    <DeleteLanBracket event={event} hasResult={hasResult} />
                </div>
            </div>
        );
    }

    const byId = entrantsById(event);
    const name = (id) => byId[id]?.name ?? 'Unknown';
    const { built } = event.bracket;
    const { done, total } = built.progress;
    const stateOf = (m) => matchState(event, m);
    // Re-find the match each render so the dialog always shows current data.
    const selected = selectedId && allMatches(built).find((m) => m.id === selectedId);
    const view = matchView(event, selected);

    const listedLan = isListedLan(event);
    // Hosts can throw any draft away. Once published, only uSync support can reset a hosted event's.
    const canReset = !live || listedLan;
    const reset = () => {
        if (live) {
            if (window.confirm('Reset this bracket and go back to seeding? Its matches are thrown away.'))
                resetPublishedBracket(event.id);
        } else if (window.confirm('Discard this bracket and go back to seeding?')) resetBracket(event.id);
    };

    const close = () => {
        setRuleError('');
        setSelectedId(null);
    };
    const rule = async (ruling) => {
        setRuleError('');
        setRevertError(null);
        setRulingPending(true);
        const { error } = await ruleOnMatch(event.id, selected.id, ruling);
        setRulingPending(false);
        if (error) setRuleError(error);
        else close();
    };

    const revert = async (decisionId) => {
        setRevertError(null);
        if (!window.confirm('Revert this decision? The match goes back to how it was before it.')) return;
        setRevertPending(true);
        const { error } = await revertDecision(event.id, decisionId);
        setRevertPending(false);
        if (error) setRevertError({ decisionId, message: error });
    };

    const result = (r) =>
        r.status === 'complete' && r.scoreA != null
            ? `${name(r.winner)} ${Math.max(r.scoreA, r.scoreB)}-${Math.min(r.scoreA, r.scoreB)}`
            : 'no result';

    return (
        <>
            {live && event.openIssues > 0 && (
                <section className={`${styles.card} ${styles.alertCard}`}>
                    <h2 className={styles.sectionTitle}>
                        {event.openIssues} issue{event.openIssues > 1 ? 's' : ''} in the queue
                    </h2>
                    <p className={styles.blurb}>
                        Disputes, no-shows and unanswered reports wait in the queue for whoever runs the event.
                    </p>
                    <Link to={eventIssueQueueUrl(event.id)} className={styles.primaryBtn}>
                        Open the queue
                    </Link>
                </section>
            )}

            <section className={styles.card}>
                <div className={styles.cardHeader}>
                    <div>
                        <h2 className={styles.sectionTitle}>{live ? 'Bracket' : 'Bracket draft'}</h2>
                        {live ? (
                            <div className={styles.progress} style={{ marginTop: '.4rem' }}>
                                <span>
                                    {done} of {total} matches decided
                                </span>
                                <div className={styles.fillBar}>
                                    <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                                </div>
                            </div>
                        ) : (
                            <p className={styles.muted} style={{ margin: '.25rem 0 0' }}>
                                Only the people running this event can see this. Publish it to show players and start
                                the matches.
                            </p>
                        )}
                    </div>
                    <div className={styles.btnRow}>
                        {!live && (
                            <Link to={eventSeedingUrl(event.id)} className={styles.ghostBtn}>
                                Edit seeding
                            </Link>
                        )}
                        {canReset && (
                            <button type="button" className={styles.dangerBtn} disabled={hasResult} onClick={reset}>
                                Reset bracket
                            </button>
                        )}
                        <DeleteLanBracket event={event} hasResult={hasResult} />
                        {!live && (
                            <button
                                type="button"
                                className={styles.primaryBtn}
                                onClick={() => publishBracket(event.id)}
                            >
                                Publish bracket
                            </button>
                        )}
                        {live && (
                            <Link to={bracketUrl(event.id)} className={styles.secondaryBtn}>
                                Player view
                            </Link>
                        )}
                    </div>
                </div>

                {canReset && hasResult && (
                    <p className={styles.fieldHint}>
                        A match already has a result, so the bracket can&apos;t be reset. To start over, the LAN&apos;s
                        owner or uSync can delete it instead.
                    </p>
                )}
                {live && (
                    <p className={styles.blurb}>
                        {listedLan
                            ? 'Click any match to enter its result.'
                            : 'Players report their own scores - when both name the same winner, that winner advances. Click any match to decide it yourself. Your decisions are final.'}
                    </p>
                )}
                {live && event.bracket.playoff?.built && <p className={styles.fieldHint}>{LOCKED_GROUP_RESULT}</p>}

                <Bracket
                    format={event.format}
                    built={built}
                    entrants={byId}
                    stateOf={stateOf}
                    onSelect={live ? (m) => setSelectedId(m.id) : undefined}
                    canSelect={(match) =>
                        ['ready', 'complete'].includes(match.status) && !groupResultLocked(event, match)
                    }
                />
            </section>

            <PlayoffControls event={event} entrants={byId} />

            {live && (
                <section className={styles.card}>
                    <h2 className={styles.sectionTitle}>Decision history</h2>
                    {decisions.length === 0 ? (
                        <p className={styles.muted}>No decisions yet.</p>
                    ) : (
                        <ul className={styles.logList}>
                            {decisions.map((d) => {
                                const m = allMatches(built).find((x) => x.id === d.matchId);
                                return (
                                    <li
                                        key={d.id}
                                        className={`${styles.logItem} ${d.reverted ? styles.logReverted : ''}`}
                                    >
                                        <div>
                                            <span className={styles.logMatch}>
                                                {m ? `${name(m.a)} vs ${name(m.b)}` : d.matchId}
                                            </span>
                                            <span className={styles.logDetail}>
                                                {ACTION_LABELS[d.action] ?? d.action}: {result(d.before)} →{' '}
                                                {result(d.after)}
                                                {d.by && ` · ${d.by}`}
                                                {' · '}
                                                {new Date(d.at).toLocaleTimeString('en-US', {
                                                    hour: 'numeric',
                                                    minute: '2-digit',
                                                })}
                                                {d.reverted && ' · Reverted'}
                                            </span>
                                        </div>
                                        {d.canRevert && !groupResultLocked(event, m) && (
                                            <button
                                                type="button"
                                                className={`${styles.ghostBtn} ${styles.smallBtn}`}
                                                disabled={revertPending}
                                                onClick={() => revert(d.id)}
                                            >
                                                <FaUndo /> Revert
                                            </button>
                                        )}
                                        {revertError?.decisionId === d.id && (
                                            <DismissibleError
                                                message={revertError.message}
                                                onDismiss={() => setRevertError(null)}
                                                className={styles.logError}
                                                buttonClassName={`${styles.ghostBtn} ${styles.smallBtn}`}
                                            />
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            )}

            {selected && (
                <ReportMatchDialog
                    key={selected.id}
                    match={selected}
                    entrants={byId}
                    bestOf={selected.bestOf ?? event.bestOf}
                    mode="host"
                    reports={view.reports ?? {}}
                    issues={view.issues ?? []}
                    error={ruleError}
                    onDismissError={() => setRuleError('')}
                    busy={rulingPending}
                    onClose={close}
                    onSave={(a, b) => rule({ action: 'award', scoreA: a, scoreB: b })}
                    onClear={() => rule({ action: 'clear' })}
                    onUphold={() => rule({ action: 'uphold' })}
                    onForfeit={(winnerId) => {
                        const win = Math.ceil((selected.bestOf ?? event.bestOf) / 2);
                        const aWins = winnerId === selected.a;
                        rule({ action: 'award', scoreA: aWins ? win : 0, scoreB: aWins ? 0 : win, forfeit: true });
                    }}
                />
            )}
        </>
    );
};
