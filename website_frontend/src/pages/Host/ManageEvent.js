import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useOutletContext, useParams } from 'react-router';
import { FaCalendarAlt, FaClock, FaGamepad, FaMapMarkerAlt, FaSitemap } from 'react-icons/fa';
import {
    useHostEvent,
    useBracketMeta,
    rulesetsFor,
    updateEvent,
    deleteEvent,
    cancelEvent,
    delayStart,
    entrantsNeedingPlayers,
    inviteAdmin,
    removeAdmin,
    hasEntryFee,
    payoutStatus,
} from 'services/brackets';
import { refreshWallet } from 'services/wallet';
import { formatMoney } from 'utils/moneyFormat';
import { Avatar, PlayerPicker } from 'components/Teams/TeamParts';
import {
    BracketError,
    Modal,
    ShareButton,
    StageChip,
    capacityLabel,
    formatDate,
    formatLabel,
    unitLabel,
    EventLoading,
    formatSummary,
    locationLabel,
    gameDisplayName,
    RestrictionList,
    RulesetInfo,
} from './hostShared';
import { SearchSelect } from './SearchSelect';
import styles from './Host.module.css';
import { EVENT_TYPES, HOSTING_DASHBOARD_PATH } from 'utils/hostEvents';

export const useManagedEvent = () => useOutletContext();

// /host/events/:eventId/* - header + tabs shared by every manage screen.
export const ManageEvent = () => {
    const { eventId } = useParams();
    const event = useHostEvent(eventId);

    // Only the host gets the manage screens; for anyone else it doesn't exist.
    if (!event || !event.canManage) {
        return (
            <EventLoading
                event={event === undefined ? undefined : null}
                backTo={HOSTING_DASHBOARD_PATH}
                backLabel="Back to your events"
            />
        );
    }

    const stage = event.stage;
    // A listed LAN's bracket: uSync staff change its entrants on the staff pass page and decide its
    // matches in person, so it has no entrant list or issue queue here.
    const tabs = [
        { to: '', label: 'Overview', end: true },
        !event.listedLan && { to: 'entrants', label: 'Entrants', count: event.entrants.length },
        { to: 'seeding', label: 'Seeding' },
        { to: 'bracket', label: 'Bracket' },
        !event.listedLan && { to: 'queue', label: 'Queue', count: event.openIssues || null },
    ].filter(Boolean);

    return (
        <div className={`standardContainer ${styles.page}`}>
            <title>{`uSync | Manage ${event.name}`}</title>
            <meta name="robots" content="noindex, nofollow" />

            <div className={styles.inner}>
                <BracketError />

                <div className={styles.pageHeader}>
                    <div>
                        <p className={styles.eyebrow}>
                            <Link to={HOSTING_DASHBOARD_PATH} className={styles.eyebrow}>
                                Event Dashboard
                            </Link>{' '}
                            / Manage event
                        </p>
                        <h1 className={styles.title}>{event.name}</h1>
                        <div className={styles.metaRow}>
                            <StageChip stage={stage} />
                            <span>
                                <FaGamepad /> {gameDisplayName(event)} · {event.teamSize}
                            </span>
                            <span>
                                <FaCalendarAlt /> {formatDate(event.startsAt)}
                                {event.delays?.length > 0 && <span className={styles.delayedTag}>Delayed</span>}
                            </span>
                            <span>
                                <FaSitemap /> {formatLabel(event)} · Bo{event.bestOf}
                            </span>
                            <span>
                                <FaMapMarkerAlt /> {locationLabel(event)}
                            </span>
                        </div>
                    </div>
                    <div className={styles.btnRow}>
                        <ShareButton event={event} />
                        <Link to={`/brackets/${event.id}`} className={styles.ghostBtn}>
                            View public page
                        </Link>
                    </div>
                </div>

                <nav className={styles.tabs} aria-label="Manage event">
                    {tabs.map((tab) => (
                        <NavLink
                            key={tab.label}
                            to={tab.to}
                            end={tab.end}
                            className={({ isActive }) => `${styles.tab} ${isActive ? styles.tabActive : ''}`}
                        >
                            {tab.label}
                            {tab.count != null && <span className={styles.tabCount}>{tab.count}</span>}
                        </NavLink>
                    ))}
                </nav>

                <Outlet context={event} />
            </div>
        </div>
    );
};

// What the host should do next, based on where the event is.
const NEXT_STEPS = {
    registration: {
        text: "Sign-ups are open. Share the event to get players in. When you're ready to build the bracket, close registration and head to Seeding.",
        to: 'entrants',
        label: 'Review entrants',
    },
    closed: {
        text: 'Registration is closed. Set the seeding order and generate your bracket.',
        to: 'seeding',
        label: 'Set seeding',
    },
    seeding: {
        text: 'Your bracket draft is ready. Check the matchups, then publish it so players can see it.',
        to: 'bracket',
        label: 'Review bracket',
    },
    live: {
        text: 'The bracket is live. Players report their own scores - step in when a match is disputed or a no-show is reported.',
        to: 'bracket',
        label: 'Open bracket',
    },
    complete: {
        text: 'Every match is done. Congratulations to your champion!',
        to: 'bracket',
        label: 'See final bracket',
    },
    cancelled: {
        text: 'This event was cancelled. Every entry fee and guaranteed prize went back to the wallet it came from.',
        to: 'entrants',
        label: 'See entrants',
    },
};

// Whether money was ever paid into the event: then it can only be cancelled, never deleted.
const heldMoney = (event) =>
    !!(event.money?.poolCents || event.money?.guaranteeFunded || event.entrants.some((e) => e.payMode));

const prizeText = (event) => {
    const money = event.money ?? {};
    const split = money.payoutStructure
        ? ` · ${money.payoutStructure.map((shareBps) => `${shareBps / 100}%`).join(' / ')}`
        : '';
    if (money.prizeFunding === 'guaranteed')
        return `${formatMoney(money.guaranteeCents)} guaranteed by you${money.guaranteeFunded ? ' (held)' : ''}${split}`;
    if (money.prizeFunding === 'entry_funded')
        return `From entry fees, after uSync's ${money.platformFeeBps / 100}% and your ${money.hostCutBps / 100}% cut${split}`;
    return event.prize || '-';
};

const DELAY_OPTIONS = [15, 30, 60];

const toLocalInput = (iso) => {
    const d = new Date(iso);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
};

const DelayDialog = ({ event, onClose }) => {
    const [mode, setMode] = useState(15);
    const [custom, setCustom] = useState(
        toLocalInput(new Date(new Date(event.startsAt).getTime() + 3600000).toISOString()),
    );
    const [reason, setReason] = useState('');
    const newStart = mode === 'custom' ? new Date(custom) : new Date(new Date(event.startsAt).getTime() + mode * 60000);
    const valid = !Number.isNaN(newStart.getTime()) && newStart > new Date(event.startsAt);

    const confirm = async () => {
        if (await delayStart(event.id, newStart.toISOString(), reason.trim())) onClose();
    };

    return (
        <Modal title="Delay start time" onClose={onClose}>
            <p className={styles.blurb}>
                Currently starts <strong>{formatDate(event.startsAt)}</strong>.
            </p>
            <div className={styles.btnRow} role="radiogroup" aria-label="Delay by">
                {DELAY_OPTIONS.map((m) => (
                    <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={mode === m}
                        className={`${styles.ghostBtn} ${styles.smallBtn} ${mode === m ? styles.segmentActive : ''}`}
                        onClick={() => setMode(m)}
                    >
                        +{m < 60 ? `${m} min` : '1 hour'}
                    </button>
                ))}
                <button
                    type="button"
                    role="radio"
                    aria-checked={mode === 'custom'}
                    className={`${styles.ghostBtn} ${styles.smallBtn} ${mode === 'custom' ? styles.segmentActive : ''}`}
                    onClick={() => setMode('custom')}
                >
                    Pick a time
                </button>
            </div>
            {mode === 'custom' && (
                <input
                    type="datetime-local"
                    className={styles.input}
                    style={{ marginTop: '.75rem' }}
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    aria-label="New start time"
                />
            )}
            <div className={styles.field} style={{ marginTop: '1rem' }}>
                <label htmlFor="delay-reason">Message to players (optional)</label>
                <input
                    id="delay-reason"
                    className={styles.input}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Server issues, starting shortly"
                    maxLength={140}
                />
            </div>
            <p className={styles.blurb} style={{ marginTop: '1rem' }}>
                {valid ? (
                    <>
                        New start: <strong>{formatDate(newStart.toISOString())}</strong>.
                    </>
                ) : (
                    'Pick a time later than the current start.'
                )}{' '}
                All {event.entrants.length} registered {unitLabel(event)} will be notified.
            </p>
            <div className={styles.formActions}>
                <button type="button" className={styles.ghostBtn} onClick={onClose}>
                    Cancel
                </button>
                <button type="button" className={styles.primaryBtn} disabled={!valid} onClick={confirm}>
                    Delay and notify
                </button>
            </div>
        </Modal>
    );
};

// The event's ruleset, which the host can switch to another one on offer until the bracket goes
// live (the server ignores changes after that).
const RulesetSection = ({ event }) => {
    const meta = useBracketMeta();
    const offered = rulesetsFor(
        meta?.games.find((g) => g.key === event.gameKey),
        event.gameTitleKey,
    );
    // A listed LAN's bracket keeps the ruleset it was created with (the server refuses a change).
    const editable =
        !event.listedLan && ['registration', 'closed', 'seeding'].includes(event.stage) && offered.length > 1;
    const choose = (key) => {
        if (key !== event.ruleset?.key) updateEvent(event.id, { ruleset: key });
    };
    return (
        <>
            <RulesetInfo event={event} />
            {editable && (
                <div className={styles.field} style={{ marginTop: '.75rem' }}>
                    <label htmlFor="ruleset">Change ruleset</label>
                    <SearchSelect
                        id="ruleset"
                        value={event.ruleset?.key ?? ''}
                        options={offered.map((r) => ({ value: r.key, label: r.name }))}
                        onChange={choose}
                        placeholder="Choose a ruleset"
                        searchPlaceholder="Search rulesets"
                    />
                    <p className={styles.fieldHint}>Locked once the bracket is live.</p>
                </div>
            )}
        </>
    );
};

export const EventOverview = () => {
    const event = useManagedEvent();
    const navigate = useNavigate();
    const [delaying, setDelaying] = useState(false);
    const stage = event.stage;
    const next = NEXT_STEPS[stage];
    const progress = event.bracket?.status && event.bracket.status !== 'draft' ? event.bracket.built.progress : null;
    const unit = unitLabel(event);

    const cancelled = stage === 'cancelled';
    const payout = payoutStatus(event);
    const remove = async () => {
        if (!window.confirm(`Delete "${event.name}"? This can't be undone.`)) return;
        if (await deleteEvent(event.id)) navigate(HOSTING_DASHBOARD_PATH);
    };
    const callOff = async () => {
        const refunds = heldMoney(event)
            ? ' Every entry fee and your guaranteed prize go back to the wallets they came from.'
            : '';
        if (!window.confirm(`Cancel "${event.name}"? Everyone entered is told, and it can't be undone.${refunds}`))
            return;
        if (await cancelEvent(event.id)) refreshWallet();
    };
    // Opening sign-ups on a guaranteed event takes the prize from the host's wallet (once).
    const toggleRegistration = async () => {
        const money = event.money ?? {};
        if (
            !event.registrationOpen &&
            money.prizeFunding === 'guaranteed' &&
            !money.guaranteeFunded &&
            !window.confirm(
                `Opening sign-ups takes your ${formatMoney(money.guaranteeCents)} guaranteed prize from your wallet. It's held for the event and comes back if you cancel. Continue?`,
            )
        )
            return;
        if (await updateEvent(event.id, { registrationOpen: !event.registrationOpen })) refreshWallet();
    };

    return (
        <>
            <div className={styles.statGrid}>
                <div className={styles.stat}>
                    <span className={styles.statLabel}>{unit[0].toUpperCase() + unit.slice(1)} signed up</span>
                    <span className={styles.statValue}>{capacityLabel(event)}</span>
                </div>
                {entrantsNeedingPlayers(event).length > 0 && (
                    <div className={styles.stat}>
                        <span className={styles.statLabel}>Need players</span>
                        <span className={styles.statValue}>{entrantsNeedingPlayers(event).length}</span>
                    </div>
                )}
                <div className={styles.stat}>
                    <span className={styles.statLabel}>Matches played</span>
                    <span className={styles.statValue}>{progress ? `${progress.done} / ${progress.total}` : '-'}</span>
                </div>
                <div className={styles.stat}>
                    <span className={styles.statLabel}>Registration</span>
                    <span className={`${styles.statValue} ${styles.statValueSmall}`}>
                        {event.registrationOpen ? 'Open' : 'Closed'}
                    </span>
                </div>
                {hasEntryFee(event) && (
                    <div className={styles.stat}>
                        <span className={styles.statLabel}>Entry fees paid in</span>
                        <span className={styles.statValue}>{formatMoney(event.money.poolCents ?? 0)}</span>
                    </div>
                )}
            </div>

            <div className={styles.twoCol}>
                <div>
                    <section className={styles.card} aria-labelledby="event-details-title">
                        <h2 id="event-details-title" className={styles.sectionTitle}>
                            Details
                        </h2>
                        <dl className={styles.detailList}>
                            <dt>Type</dt>
                            <dd>{EVENT_TYPES[event.eventType] ?? '-'}</dd>
                            <dt>Game</dt>
                            <dd>{gameDisplayName(event)}</dd>
                            <dt>Format</dt>
                            <dd>{formatSummary(event)}</dd>
                            <dt>Team size</dt>
                            <dd>{event.teamSize}</dd>
                            {!event.listedLan && (
                                <>
                                    <dt>Max {unit}</dt>
                                    <dd>{event.maxEntrants ?? 'No cap'}</dd>
                                    <dt>Min {unit}</dt>
                                    <dd>{event.minEntrants ?? 'None'}</dd>
                                </>
                            )}
                            <dt>Starts</dt>
                            <dd>{formatDate(event.startsAt)}</dd>
                            <dt>Location</dt>
                            <dd>{locationLabel(event)}</dd>
                            {/* Restrictions, money, the no-show timer and team limits only apply to hosted events. */}
                            {!event.listedLan && (
                                <>
                                    <dt>Restrictions</dt>
                                    <dd>{event.restrictions?.length ? <RestrictionList event={event} /> : 'None'}</dd>
                                    <dt>Entry fee</dt>
                                    <dd>
                                        {hasEntryFee(event)
                                            ? `${formatMoney(event.money.entryFeeCents)} per player, from wallets`
                                            : event.payments?.enabled
                                              ? `${event.entryFee} via uSync payments`
                                              : event.entryFee || 'Free'}
                                    </dd>
                                    <dt>Prize</dt>
                                    <dd>{prizeText(event)}</dd>
                                    {payout && (
                                        <>
                                            <dt>Payout</dt>
                                            <dd>
                                                {payout.state === 'paid'
                                                    ? `Paid out ${formatDate(payout.at)}`
                                                    : `Due ${formatDate(payout.at)} if nothing is open in your queue (a corrected result restarts the 24 hours)`}
                                            </dd>
                                        </>
                                    )}
                                    <dt>No-show timer</dt>
                                    <dd>
                                        {event.noShowMinutes == null
                                            ? 'Off'
                                            : `${event.noShowMinutes} min after each match starts`}
                                    </dd>
                                </>
                            )}
                        </dl>
                    </section>
                    <section className={styles.card}>
                        {event.description && (
                            <>
                                <h2 className={styles.sectionTitle}>Description</h2>
                                <p className={styles.preWrap}>{event.description}</p>
                            </>
                        )}
                        <h2 className={styles.sectionTitle} style={{ marginTop: event.description ? '1.25rem' : 0 }}>
                            Rules
                        </h2>
                        <RulesetSection event={event} />
                    </section>
                </div>

                <div>
                    <section className={`${styles.card} ${styles.nextStep}`}>
                        <h2 className={styles.sectionTitle}>Next step</h2>
                        <p>
                            {next.text}
                            {stage === 'complete' &&
                                payout &&
                                (payout.state === 'paid'
                                    ? ' Prizes and your share have been paid out to wallets.'
                                    : ` Prizes and your share pay out ${formatDate(payout.at)}. Settle anything in your queue first: an open issue holds the payout.`)}
                        </p>
                        <Link to={next.to} className={styles.primaryBtn}>
                            {next.label}
                        </Link>
                    </section>

                    <section className={styles.card}>
                        <h2 className={styles.sectionTitle}>Start time</h2>
                        <p className={styles.blurb}>{formatDate(event.startsAt)}</p>
                        {event.delays?.length > 0 && (
                            <ul className={styles.delayList}>
                                {event.delays.map((d, i) => (
                                    <li key={i}>
                                        Delayed from {formatDate(d.from)}
                                        {d.reason && <> - "{d.reason}"</>}
                                    </li>
                                ))}
                            </ul>
                        )}
                        <button
                            type="button"
                            className={styles.secondaryBtn}
                            disabled={stage === 'complete' || cancelled}
                            onClick={() => setDelaying(true)}
                        >
                            <FaClock /> Delay start
                        </button>
                    </section>

                    {/* A listed LAN's teams come from its passes: staff never open sign-ups or add admins. */}
                    {!event.listedLan && (
                        <>
                            <section className={styles.card}>
                                <h2 className={styles.sectionTitle}>Registration</h2>
                                <p className={styles.blurb}>
                                    {cancelled
                                        ? 'The event was cancelled.'
                                        : event.stage === 'live' || event.stage === 'complete'
                                          ? 'Registration closed automatically when the bracket was published.'
                                          : event.registrationOpen
                                            ? 'Players can currently sign up.'
                                            : 'New sign-ups are paused.'}
                                </p>
                                <div className={styles.btnRow}>
                                    <button
                                        type="button"
                                        className={styles.secondaryBtn}
                                        disabled={event.stage === 'live' || event.stage === 'complete' || cancelled}
                                        onClick={toggleRegistration}
                                    >
                                        {event.registrationOpen ? 'Close registration' : 'Reopen registration'}
                                    </button>
                                    <ShareButton event={event} className={styles.ghostBtn} />
                                    {event.isHost && !cancelled && stage !== 'complete' && (
                                        <button type="button" className={styles.dangerBtn} onClick={callOff}>
                                            Cancel event
                                        </button>
                                    )}
                                    {event.isHost && !heldMoney(event) && (
                                        <button type="button" className={styles.dangerBtn} onClick={remove}>
                                            Delete event
                                        </button>
                                    )}
                                </div>
                                {event.isHost && heldMoney(event) && !cancelled && (
                                    <p className={styles.fieldHint}>
                                        Money has been paid into this event, so it can be cancelled (everyone is
                                        refunded) but not deleted.
                                    </p>
                                )}
                            </section>

                            <AdminsCard event={event} />
                        </>
                    )}
                </div>
            </div>

            {delaying && <DelayDialog event={event} onClose={() => setDelaying(false)} />}
        </>
    );
};

// Who helps run the event. The host invites players by searching for them; each accepts from
// their notifications and can then manage the event (everything but deleting it or changing admins).
const AdminsCard = ({ event }) => {
    const [busy, setBusy] = useState(false);
    const admins = event.admins ?? [];

    const invite = async (picked) => {
        const added = picked[picked.length - 1];
        if (!added) return;
        setBusy(true);
        await inviteAdmin(event.id, added.public_id);
        setBusy(false);
    };

    const remove = async (admin) => {
        const verb = admin.status === 'pending' ? 'Cancel the admin invite for' : 'Remove admin';
        if (!window.confirm(`${verb} ${admin.username}?`)) return;
        setBusy(true);
        await removeAdmin(event.id, admin.id);
        setBusy(false);
    };

    return (
        <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Admins</h2>
            <p className={styles.blurb}>
                {event.isHost
                    ? 'Admins can edit the event, seed the bracket and report scores like you. Only you can delete the event or change admins.'
                    : "You're an admin for this event."}
            </p>
            {admins.length > 0 && (
                <ul className={styles.adminList}>
                    {admins.map((a) => (
                        <li key={a.id} className={styles.adminRow}>
                            <Avatar src={a.profile_picture} name={a.username} size={24} />
                            <span>{a.username}</span>
                            <span className={styles.muted}>{a.status === 'pending' ? 'Invited' : 'Admin'}</span>
                            {event.isHost && (
                                <button
                                    type="button"
                                    className={`${styles.ghostBtn} ${styles.smallBtn}`}
                                    disabled={busy}
                                    onClick={() => remove(a)}
                                >
                                    {a.status === 'pending' ? 'Cancel' : 'Remove'}
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {event.isHost && (
                <>
                    <label className={styles.fieldLabel} htmlFor="assign-admin">
                        Assign an admin
                    </label>
                    <PlayerPicker
                        id="assign-admin"
                        selected={[]}
                        onChange={invite}
                        exclude={admins.map((a) => a.username)}
                    />
                </>
            )}
        </section>
    );
};
