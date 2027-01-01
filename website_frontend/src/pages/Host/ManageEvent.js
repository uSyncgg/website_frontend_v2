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
    canDelayStart,
    entrantsNeedingPlayers,
    inviteAdmin,
    removeAdmin,
    hasEntryFee,
    payoutStatus,
    isBeforeLive,
    isFinished,
    isLive,
} from 'services/brackets';
import {
    bracketUrl,
    eventBracketUrl,
    eventDashboardUrl,
    eventEntrantsUrl,
    eventIssueQueueUrl,
    eventSeedingUrl,
    manageEventUrl,
} from 'routes/routePaths';
import { refreshWallet } from 'services/wallet';
import { formatDate } from 'utils/formatDate';
import { formatMoney } from 'utils/moneyFormat';
import { Avatar, PlayerPicker } from 'components/Teams/TeamParts';
import {
    BracketError,
    Modal,
    ShareButton,
    StageChip,
    capacityLabel,
    formatLabel,
    unitLabel,
    EventLoading,
    locationLabel,
    gameDisplayName,
    RestrictionList,
    RulesetInfo,
    EventDetailsCard,
} from './hostShared';
import { EditHostedDetails } from './EditHostedDetails';
import { EventImagesCard } from './EventImagesCard';
import { SearchSelect } from './SearchSelect';
import { useManagingRole, whose } from './useManagingRole';
import styles from './Host.module.css';
import { isListedLan, statedPrize } from 'utils/hostEvents';

export const useManagedEvent = () => useOutletContext();

const StaffNotice = ({ event }) =>
    useManagingRole(event) === 'staff' && (
        <p className={styles.blurb}>You&apos;re managing this event as uSync staff.</p>
    );

// /host/events/:eventId/* - header + tabs shared by every manage screen.
export const ManageEvent = () => {
    const { eventId } = useParams();
    const event = useHostEvent(eventId);

    // Only who can run the event gets the manage screens; for anyone else it doesn't exist.
    if (!event || !event.canManage) {
        return (
            <EventLoading
                event={event === undefined ? undefined : null}
                backTo={eventDashboardUrl('hosting')}
                backLabel="Back to your events"
            />
        );
    }

    const stage = event.stage;
    // A listed LAN's matches are decided in person, so its bracket has no issue queue.
    const tabs = [
        { to: manageEventUrl(event.id), label: 'Overview', end: true },
        { to: eventEntrantsUrl(event.id), label: 'Entrants', count: event.entrants.length },
        { to: eventSeedingUrl(event.id), label: 'Seeding' },
        { to: eventBracketUrl(event.id), label: 'Bracket' },
        !isListedLan(event) && { to: eventIssueQueueUrl(event.id), label: 'Queue', count: event.openIssues || null },
    ].filter(Boolean);

    return (
        <div className={`standardContainer ${styles.page}`}>
            <title>{`uSync | Manage ${event.name}`}</title>
            <meta name="robots" content="noindex, nofollow" />

            <div className={styles.inner}>
                <BracketError />
                <StaffNotice event={event} />

                <div className={styles.pageHeader}>
                    <div>
                        <p className={styles.eyebrow}>
                            <Link to={eventDashboardUrl('hosting')} className={styles.eyebrow}>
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
                        <Link to={bracketUrl(event.id)} className={styles.ghostBtn}>
                            View bracket page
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

// What the host should do next, based on where the event is. Seeding's depends on whether
// there's a draft yet: nextStep.
const NEXT_STEPS = {
    registration: {
        text: "Sign-ups are open. Share the event to get players in. When you're ready to build the bracket, close registration and head to Seeding.",
        sectionUrl: eventEntrantsUrl,
        label: 'Review entrants',
    },
    seedingWithoutDraft: {
        text: 'Registration is closed. Set the seeding order and generate your bracket.',
        sectionUrl: eventSeedingUrl,
        label: 'Set seeding',
    },
    seeding: {
        text: 'Your bracket draft is ready. Check the matchups, then publish it so players can see it.',
        sectionUrl: eventBracketUrl,
        label: 'Review bracket',
    },
    live: {
        text: 'The bracket is live. Players report their own scores - step in when a match is disputed or a no-show is reported.',
        sectionUrl: eventBracketUrl,
        label: 'Open bracket',
    },
    complete: {
        text: 'Every match is done. Congratulations to your champion!',
        sectionUrl: eventBracketUrl,
        label: 'See final bracket',
    },
    paid_out: {
        text: 'Every match is done. Congratulations to your champion!',
        sectionUrl: eventBracketUrl,
        label: 'See final bracket',
    },
    cancelled: {
        text: 'This event was cancelled. Every entry fee and guaranteed prize went back to the wallet it came from.',
        sectionUrl: eventEntrantsUrl,
        label: 'See entrants',
    },
};

// Its teams can't report scores, so there's nothing to wait for.
const LISTED_LAN_LIVE = { ...NEXT_STEPS.live, text: 'The bracket is live. Enter each result as its match ends.' };

const nextStep = (event) => {
    if (event.stage === 'live' && isListedLan(event)) return LISTED_LAN_LIVE;
    return event.stage === 'seeding' && !event.bracket ? NEXT_STEPS.seedingWithoutDraft : NEXT_STEPS[event.stage];
};

const payoutNote = (event) => {
    if (event.stage === 'paid_out') return ` Prizes and ${whose(event)} share have been paid out to wallets.`;
    const payout = payoutStatus(event);
    return event.stage === 'complete' && payout
        ? ` Prizes and ${whose(event)} share pay out ${formatDate(payout.at)}. Settle anything in your queue first: an open issue holds the payout.`
        : '';
};

// Whether money was ever paid into the event, so cancelling it refunds someone.
const heldMoney = (event) =>
    !!(event.money?.poolCents || event.money?.guaranteeFunded || event.entrants.some((e) => e.payMode));

const prizeText = (event) => {
    const money = event.money ?? {};
    const split = money.payoutStructure
        ? ` · ${money.payoutStructure.map((shareBps) => `${shareBps / 100}%`).join(' / ')}`
        : '';
    if (money.prizeFunding === 'guaranteed')
        return `${formatMoney(money.guaranteeCents)} guaranteed by ${event.isEventOwner ? 'you' : 'the host'}${money.guaranteeFunded ? ' (held)' : ''}${split}`;
    if (money.prizeFunding === 'entry_funded')
        return `From entry fees, after uSync's ${money.platformFeeBps / 100}% and ${whose(event)} ${money.hostCutBps / 100}% cut${split}`;
    return statedPrize(event) || '-';
};

const StaffHostedDetails = ({ event }) => {
    const unit = unitLabel(event);
    const payout = payoutStatus(event);
    return (
        <>
            <dt>Max {unit}</dt>
            <dd>{event.maxEntrants ?? 'No cap'}</dd>
            <dt>Min {unit}</dt>
            <dd>{event.minEntrants ?? 'None'}</dd>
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
            <dd>{event.noShowMinutes == null ? 'Off' : `${event.noShowMinutes} min after each match starts`}</dd>
        </>
    );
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
    const editable = !isListedLan(event) && isBeforeLive(event) && offered.length > 1;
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
    const role = useManagingRole(event);
    const [delaying, setDelaying] = useState(false);
    const stage = event.stage;
    const next = nextStep(event);
    const progress = event.bracket?.status && event.bracket.status !== 'draft' ? event.bracket.built.progress : null;
    const unit = unitLabel(event);

    const cancelled = stage === 'cancelled';
    const remove = async () => {
        if (!window.confirm(`Delete "${event.name}"? This can't be undone.`)) return;
        if (await deleteEvent(event.id)) navigate(eventDashboardUrl('hosting'));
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
                `Opening sign-ups takes ${whose(event)} ${formatMoney(money.guaranteeCents)} guaranteed prize from ${
                    event.isEventOwner ? 'your' : 'their'
                } wallet. It's held for the event and ${
                    event.isEventOwner ? 'comes back if you cancel' : 'goes back if the event is cancelled'
                }. Continue?`,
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
                    <EventDetailsCard event={event} hostedRows={<StaffHostedDetails event={event} />} />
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
                    <EditHostedDetails event={event} />
                    <EventImagesCard event={event} />
                </div>

                <div>
                    <section className={`${styles.card} ${styles.nextStep}`}>
                        <h2 className={styles.sectionTitle}>Next step</h2>
                        <p>
                            {next.text}
                            {payoutNote(event)}
                        </p>
                        <Link to={next.sectionUrl(event.id)} className={styles.primaryBtn}>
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
                        {canDelayStart(event) && (
                            <button
                                type="button"
                                className={styles.secondaryBtn}
                                disabled={isFinished(event) || cancelled}
                                onClick={() => setDelaying(true)}
                            >
                                <FaClock /> Delay start
                            </button>
                        )}
                    </section>

                    {/* A listed LAN's teams come from its passes, so it has no sign-ups to open. */}
                    {!isListedLan(event) && (
                        <>
                            <section className={styles.card}>
                                <h2 className={styles.sectionTitle}>Registration</h2>
                                <p className={styles.blurb}>
                                    {cancelled
                                        ? 'The event was cancelled.'
                                        : isLive(event)
                                          ? 'Registration closed automatically when the bracket was published.'
                                          : event.registrationOpen
                                            ? 'Players can currently sign up.'
                                            : 'New sign-ups are paused.'}
                                </p>
                                <div className={styles.btnRow}>
                                    {(event.registrationOpen || event.canChangeHostsMoney) && (
                                        <button
                                            type="button"
                                            className={styles.secondaryBtn}
                                            disabled={isLive(event) || cancelled}
                                            onClick={toggleRegistration}
                                        >
                                            {event.registrationOpen ? 'Close registration' : 'Reopen registration'}
                                        </button>
                                    )}
                                    <ShareButton event={event} className={styles.ghostBtn} />
                                    {event.isEventOwner && !cancelled && !isFinished(event) && (
                                        <button type="button" className={styles.dangerBtn} onClick={callOff}>
                                            Cancel event
                                        </button>
                                    )}
                                    {event.canDelete && (
                                        <button type="button" className={styles.dangerBtn} onClick={remove}>
                                            Delete event
                                        </button>
                                    )}
                                </div>
                                {event.isEventOwner && !event.canDelete && (
                                    <p className={styles.fieldHint}>
                                        You can only delete an event once it's cancelled, and only if it never went live
                                        and never took any money.
                                    </p>
                                )}
                            </section>

                            <AdminsCard event={event} />
                        </>
                    )}
                    {isListedLan(event) && (role === 'owner' || role === 'event_admin') && <AdminsCard event={event} />}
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
    const role = useManagingRole(event);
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
            {role === 'owner' && (
                <p className={styles.blurb}>
                    {isListedLan(event)
                        ? 'Admins can run the bracket like you: its entrants, seeding and results. Only you can change the event or its admins.'
                        : 'Admins can edit the event, seed the bracket and report scores like you. Only you can delete the event or change admins.'}
                </p>
            )}
            {role === 'event_admin' && <p className={styles.blurb}>You&apos;re an admin for this event.</p>}
            {admins.length > 0 && (
                <ul className={styles.adminList}>
                    {admins.map((a) => (
                        <li key={a.id} className={styles.adminRow}>
                            <Avatar src={a.profile_picture} name={a.username} size={24} />
                            <span>{a.username}</span>
                            <span className={styles.muted}>{a.status === 'pending' ? 'Invited' : 'Admin'}</span>
                            {event.isEventOwner && (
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
            {event.isEventOwner && (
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
