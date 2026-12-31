import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { FaCalendarAlt, FaPlus, FaSitemap } from 'react-icons/fa';
import { useCurrentUser } from 'hooks';
import { useOwnListedEvents } from 'hooks/useOwnListedEvents';
import {
    addProfileUrl,
    bracketUrl,
    createEventUrl,
    eventIssueQueueUrl,
    manageEventUrl,
    matchUrl,
} from 'routes/routePaths';
import { useHostEvents, useEnteredEvents, isFinished } from 'services/brackets';
import { ordinal } from 'utils/placement';
import { formatMoney } from 'utils/moneyFormat';
import { EVENT_TYPES, gameDisplayName } from 'utils/hostEvents';
import { PROFILE_LABELS, canPostEvents, isHostingProfile, isOfferedPosting, postingProfile } from 'utils/profiles';
import { getApiErrorMessage } from 'utils/apiError';
import { DraftEvents } from './DraftEvents';
import { useListedEventActions } from './ListedEventActions';
import { ListedEventCard, ListedEvents } from './ListedEvents';
import { PublishedEventNotice } from './PublishedEventNotice';
import { TeamsTab } from './TeamsTab';
import { BracketError, ShareButton, StageChip, formatDate, formatLabel } from './hostShared';
import styles from './Host.module.css';

// The cards here are summaries the server sends a page at a time (see services/brackets):
// counts, stage, the viewer's entrant and match, and for finished events the winner.

const TABS = [
    ['entered', 'Entered'],
    ['teams', 'Teams'],
    ['hosting', 'Hosting'],
    ['archived', 'Archived'],
];

const isTeam = (event) => event.teamSize !== '1v1';
const unitOf = (event) => (isTeam(event) ? 'teams' : 'players');
const capacityOf = (event) =>
    event.maxEntrants == null ? `${event.signedUp} (no cap)` : `${event.signedUp} / ${event.maxEntrants}`;

const LoadMore = ({ hasMore, onClick }) =>
    hasMore ? (
        <div className={styles.btnRow} style={{ justifyContent: 'center', marginTop: '1rem' }}>
            <button type="button" className={styles.ghostBtn} onClick={onClick}>
                Load more
            </button>
        </div>
    ) : null;

// The events you're signed up for (any view), each linking to its public page.
const EnteredTab = () => {
    const page = useEnteredEvents();
    const entered = page.events.filter((e) => !isFinished(e));

    if (!page.loading && entered.length === 0) {
        return (
            <div className={styles.emptyState}>
                <h2 className={styles.sectionTitle}>You're not entered in any events</h2>
                <p className={styles.muted}>Events you sign up for show up here, with your team and your bracket.</p>
                <Link to="/games" className={styles.secondaryBtn}>
                    Find an event
                </Link>
            </div>
        );
    }

    return (
        <>
            <div className={styles.eventGrid}>
                {entered.map((event) => (
                    <div key={event.id} className={styles.eventCard}>
                        <Link to={bracketUrl(event.id)} className={styles.eventCardLink}>
                            <div className={styles.eventCardTop}>
                                <div>
                                    <h2 className={styles.eventName}>{event.name}</h2>
                                    <p className={styles.eventGame}>
                                        {gameDisplayName(event)} · {EVENT_TYPES[event.eventType] ?? 'Event'} ·{' '}
                                        {event.teamSize}
                                    </p>
                                </div>
                                <StageChip stage={event.stage} />
                            </div>
                            <div className={styles.metaRow}>
                                <span>
                                    <FaCalendarAlt /> {formatDate(event.startsAt)}
                                </span>
                                <span>
                                    <FaSitemap /> {formatLabel(event)}
                                </span>
                            </div>
                            {event.viewerEntrantName && (
                                <p className={styles.blurb}>
                                    Entered as <strong>{event.viewerEntrantName}</strong>
                                </p>
                            )}
                        </Link>
                        <div className={styles.eventCardActions}>
                            {event.viewerMatch && (
                                <Link
                                    to={matchUrl(event.id, event.viewerMatch.id)}
                                    className={`${styles.primaryBtn} ${styles.smallBtn}`}
                                >
                                    Your match vs {event.viewerMatch.opponent}
                                </Link>
                            )}
                            <Link to={bracketUrl(event.id)} className={`${styles.secondaryBtn} ${styles.smallBtn}`}>
                                Event page
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
            <LoadMore hasMore={!!page.nextCursor} onClick={page.loadMore} />
        </>
    );
};

// The events you run. Only while viewing as a host or venue; from another view it offers to
// switch (or to add a host profile if the account has none). Events you're an admin of show in
// any view, since admins are player profiles.
const HostingTab = () => {
    const { defaultProfile, profiles, switchProfile } = useCurrentUser();
    const page = useHostEvents();
    const listed = useOwnListedEvents({ only: 'current', skip: !isHostingProfile(defaultProfile) });
    const events = page.events.filter((e) => !isFinished(e));
    const adminEvents = events.filter((e) => !e.isEventOwner);
    const [switching, setSwitching] = useState(false);
    const [error, setError] = useState('');

    if (!isHostingProfile(defaultProfile)) {
        const hostProfile = profiles.find(isHostingProfile);
        const switchTo = async () => {
            setSwitching(true);
            setError('');
            try {
                await switchProfile(hostProfile.type);
            } catch (err) {
                setError(getApiErrorMessage(err));
            }
            setSwitching(false);
        };

        return (
            <>
                {adminEvents.length > 0 && (
                    <>
                        <h2 className={styles.sectionTitle}>Events you're an admin for</h2>
                        <HostedGrid events={adminEvents} />
                    </>
                )}
                <div className={styles.emptyState} style={adminEvents.length ? { marginTop: '1.5rem' } : undefined}>
                    {hostProfile ? (
                        <>
                            <h2 className={styles.sectionTitle}>
                                Switch to {PROFILE_LABELS[hostProfile.type]} to see the events you host
                            </h2>
                            <p className={styles.muted}>
                                You're viewing as {PROFILE_LABELS[defaultProfile?.type] ?? 'a player'}.
                            </p>
                            <button type="button" className={styles.primaryBtn} onClick={switchTo} disabled={switching}>
                                {switching ? 'Switching…' : `Switch to ${PROFILE_LABELS[hostProfile.type]}`}
                            </button>
                            {error && <p className={styles.fieldError}>{error}</p>}
                        </>
                    ) : (
                        <>
                            <h2 className={styles.sectionTitle}>Host your own events</h2>
                            <p className={styles.muted}>
                                Add a host profile in Settings to post events and run brackets on uSync.
                            </p>
                            <Link to={addProfileUrl('host')} className={styles.primaryBtn}>
                                Add a host profile
                            </Link>
                        </>
                    )}
                </div>
            </>
        );
    }

    if (!page.loading && events.length === 0) {
        return (
            <>
                <div className={styles.emptyState}>
                    <h2 className={styles.sectionTitle}>
                        {listed.events.length > 0 ? 'No hosted events yet' : 'No events yet'}
                    </h2>
                    {canPostEvents(defaultProfile) ? (
                        <>
                            <p className={styles.muted}>Create your first event to start taking sign-ups.</p>
                            <Link to={createEventUrl()} className={styles.primaryBtn}>
                                <FaPlus /> Create event
                            </Link>
                        </>
                    ) : (
                        <p className={styles.muted}>Venue profiles can't post events for now.</p>
                    )}
                </div>
                <ListedEvents list={listed} />
            </>
        );
    }

    return (
        <>
            {adminEvents.length > 0 && (
                <p className={styles.muted}>
                    Includes {adminEvents.length} event{adminEvents.length > 1 ? 's' : ''} you're an admin for.
                </p>
            )}
            <HostedGrid events={events} />
            <LoadMore hasMore={!!page.nextCursor} onClick={page.loadMore} />
            <ListedEvents list={listed} />
        </>
    );
};

// Cards for events you run or help run, each linking to its manage screens.
const HostedGrid = ({ events }) => (
    <div className={styles.eventGrid}>
        {events.map((event) => {
            const filled = event.maxEntrants ? Math.min(100, (event.signedUp / event.maxEntrants) * 100) : 100;
            return (
                <div key={event.id} className={styles.eventCard}>
                    <Link to={manageEventUrl(event.id)} className={styles.eventCardLink}>
                        <div className={styles.eventCardTop}>
                            <div>
                                <h2 className={styles.eventName}>{event.name}</h2>
                                <p className={styles.eventGame}>
                                    {gameDisplayName(event)} · {EVENT_TYPES[event.eventType] ?? 'Event'} ·{' '}
                                    {event.teamSize}
                                </p>
                            </div>
                            <div className={styles.btnRow}>
                                {!event.isEventOwner && <span className={styles.chip}>Admin</span>}
                                <StageChip stage={event.stage} />
                            </div>
                        </div>
                        <div className={styles.metaRow}>
                            <span>
                                <FaCalendarAlt /> {formatDate(event.startsAt)}
                            </span>
                            <span>
                                <FaSitemap /> {formatLabel(event)}
                            </span>
                        </div>
                        <div>
                            <div className={styles.fillLabel}>
                                <span>
                                    {capacityOf(event)} {unitOf(event)}
                                    {(event.needsPlayers ?? event.pending) > 0
                                        ? ` · ${event.needsPlayers ?? event.pending} need players`
                                        : ''}
                                </span>
                            </div>
                            <div className={styles.fillBar}>
                                <span style={{ width: `${filled}%` }} />
                            </div>
                        </div>
                    </Link>
                    <div className={styles.eventCardActions}>
                        <Link to={manageEventUrl(event.id)} className={`${styles.secondaryBtn} ${styles.smallBtn}`}>
                            Manage
                        </Link>
                        {event.openIssues > 0 && (
                            <Link
                                to={eventIssueQueueUrl(event.id)}
                                className={`${styles.primaryBtn} ${styles.smallBtn}`}
                            >
                                Queue ({event.openIssues})
                            </Link>
                        )}
                        <ShareButton event={event} className={`${styles.ghostBtn} ${styles.smallBtn}`} />
                        <Link to={bracketUrl(event.id)} className={`${styles.ghostBtn} ${styles.smallBtn}`}>
                            Public page
                        </Link>
                    </div>
                </div>
            );
        })}
    </div>
);

const ARCHIVE_FILTERS = [
    ['all', 'All'],
    ['hosted', 'Hosted'],
    ['played', 'Played'],
    ['listed', 'Listed'],
];
const ARCHIVE_EMPTY = {
    all: 'No finished events yet',
    hosted: 'No finished events you hosted yet',
    played: 'No finished events you played in yet',
    listed: 'No finished events you listed yet',
};

// An event with no dates to show comes first among the newest, as the API sorts them.
const startOf = ({ event }) => (event.startsAt === null ? Infinity : new Date(event.startsAt).getTime());
const byOldest = (x, y) => (startOf(x) === startOf(y) ? 0 : startOf(x) < startOf(y) ? -1 : 1);

// Finished events: the ones you ran (or helped run), the ones you played in and the ones you listed.
// Filter by which, sort by date, see who won, start a new event from one you hosted with Duplicate,
// and delete a cancelled one you listed.
const ArchivedTab = () => {
    const { defaultProfile, profiles } = useCurrentUser();
    const canDuplicate = !!postingProfile(profiles) && isOfferedPosting(defaultProfile);
    const hosting = useHostEvents();
    const entered = useEnteredEvents();
    const listed = useOwnListedEvents({ only: 'finished' });
    const { ask, doneNotice, dialog } = useListedEventActions(listed.reload);
    const [filter, setFilter] = useState('all');
    const [sort, setSort] = useState('newest');

    const rows = useMemo(() => {
        const byId = new Map();
        for (const event of hosting.events.filter(isFinished))
            byId.set(event.id, { event, hosted: true, played: false });
        for (const event of entered.events.filter(isFinished)) {
            byId.set(event.id, { ...(byId.get(event.id) ?? { event, hosted: false }), event, played: true });
        }
        const list = [...byId.values(), ...listed.events.map((event) => ({ event, listed: true }))];
        return list
            .filter((r) => filter === 'all' || r[filter])
            .sort((x, y) => (sort === 'newest' ? byOldest(y, x) : byOldest(x, y)));
    }, [hosting.events, entered.events, listed.events, filter, sort]);

    const showsListed = filter === 'all' || filter === 'listed';
    const listedError = showsListed ? listed.error : '';
    const loadsMore = [
        filter !== 'listed' && hosting.nextCursor && hosting.loadMore,
        showsListed && !listedError && listed.hasMore && listed.loadMore,
    ].filter(Boolean);

    return (
        <>
            <div className={styles.archiveBar}>
                <div className={styles.segmented} role="radiogroup" aria-label="Show">
                    {ARCHIVE_FILTERS.map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            role="radio"
                            aria-checked={filter === key}
                            className={`${styles.segment} ${filter === key ? styles.segmentActive : ''}`}
                            onClick={() => setFilter(key)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <label className={styles.archiveSort}>
                    Sort
                    <select
                        className={styles.select}
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                        aria-label="Sort"
                    >
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                    </select>
                </label>
            </div>

            {doneNotice}
            {rows.length === 0 ? (
                // Until the listed ones are known, there may be some.
                !(showsListed && listed.loading) &&
                !listedError && (
                    <div className={styles.emptyState}>
                        <h2 className={styles.sectionTitle}>{ARCHIVE_EMPTY[filter]}</h2>
                        <p className={styles.muted}>
                            {filter === 'listed'
                                ? "Listed events move here once they're over or cancelled."
                                : 'Events move here once every match is played.'}
                        </p>
                    </div>
                )
            ) : (
                <div className={styles.eventGrid}>
                    {rows.map(({ event, hosted, played, listed: isListed }) =>
                        isListed ? (
                            <ListedEventCard key={event.id} event={event} onAct={ask} inArchive />
                        ) : (
                            <div key={event.id} className={styles.eventCard}>
                                <Link to={bracketUrl(event.id)} className={styles.eventCardLink}>
                                    <div className={styles.eventCardTop}>
                                        <div>
                                            <h2 className={styles.eventName}>{event.name}</h2>
                                            <p className={styles.eventGame}>
                                                {gameDisplayName(event)} · {EVENT_TYPES[event.eventType] ?? 'Event'} ·{' '}
                                                {event.teamSize}
                                            </p>
                                        </div>
                                        <div className={styles.btnRow}>
                                            {hosted && (
                                                <span className={styles.chip}>
                                                    {event.isEventOwner ? 'Hosted' : 'Admin'}
                                                </span>
                                            )}
                                            {played && <span className={styles.chip}>Played</span>}
                                        </div>
                                    </div>
                                    <div className={styles.metaRow}>
                                        <span>
                                            <FaCalendarAlt /> {formatDate(event.startsAt)}
                                        </span>
                                        <span>
                                            <FaSitemap /> {formatLabel(event)}
                                        </span>
                                    </div>
                                    <p className={styles.blurb}>
                                        {event.winner && (
                                            <>
                                                Winner: <strong>{event.winner}</strong>
                                            </>
                                        )}
                                        {played && event.viewerEntrantName && (
                                            <>
                                                {event.winner ? ' · ' : ''}You played as{' '}
                                                <strong>{event.viewerEntrantName}</strong>
                                                {event.viewerPlace ? ` (${ordinal(event.viewerPlace)})` : ''}
                                                {event.viewerPrizeCents > 0 && (
                                                    <>
                                                        {' '}
                                                        · won <strong>{formatMoney(event.viewerPrizeCents)}</strong>
                                                    </>
                                                )}
                                            </>
                                        )}
                                    </p>
                                </Link>
                                <div className={styles.eventCardActions}>
                                    <Link
                                        to={bracketUrl(event.id)}
                                        className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                                    >
                                        Results
                                    </Link>
                                    {canDuplicate && hosted && event.isEventOwner && (
                                        <Link
                                            to={createEventUrl({ from: event.id })}
                                            className={`${styles.ghostBtn} ${styles.smallBtn}`}
                                        >
                                            Duplicate
                                        </Link>
                                    )}
                                </div>
                            </div>
                        ),
                    )}
                </div>
            )}
            {listedError && (
                <div role="alert" className={styles.dashboardSection}>
                    <p className={styles.fieldError}>{listedError}</p>
                    <button type="button" className={`${styles.ghostBtn} ${styles.smallBtn}`} onClick={listed.loadMore}>
                        Try again
                    </button>
                </div>
            )}
            <LoadMore hasMore={loadsMore.length > 0} onClick={() => loadsMore.forEach((loadMore) => loadMore())} />
            {dialog}
        </>
    );
};

// /dashboard - the Event Dashboard, for every signed-in account. Entered: the events you're
// signed up for. Hosting: the events you run (in a host or venue view). ?tab= picks the tab;
// by default hosts land on Hosting and everyone else on Entered.
export const EventDashboard = () => {
    const { defaultProfile } = useCurrentUser();
    const [searchParams, setSearchParams] = useSearchParams();
    const isHosting = isHostingProfile(defaultProfile);
    const tab = TABS.some(([key]) => key === searchParams.get('tab'))
        ? searchParams.get('tab')
        : isHosting
          ? 'hosting'
          : 'entered';

    return (
        <div className={`standardContainer ${styles.page}`}>
            <title>uSync | Event Dashboard</title>
            <meta name="robots" content="noindex, nofollow" />

            <div className={styles.inner}>
                <BracketError />
                <PublishedEventNotice />

                <div className={styles.pageHeader}>
                    <div>
                        <p className={styles.eyebrow}>Event Dashboard</p>
                        <h1 className={styles.title}>Your events</h1>
                        <p className={styles.subtitle}>
                            The events you've entered, your teams, and the ones you run
                            {isHosting ? '' : ' when you view as a host'}.
                        </p>
                    </div>
                    {canPostEvents(defaultProfile) && tab === 'hosting' && (
                        <div className={styles.btnRow}>
                            <Link to={createEventUrl()} className={styles.primaryBtn}>
                                <FaPlus /> Create event
                            </Link>
                        </div>
                    )}
                </div>

                <nav className={styles.tabs} aria-label="Event Dashboard">
                    {TABS.map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={tab === key}
                            className={`${styles.tab} ${styles.tabButton} ${tab === key ? styles.tabActive : ''}`}
                            onClick={() => setSearchParams({ tab: key }, { replace: true })}
                        >
                            {label}
                        </button>
                    ))}
                </nav>

                {tab === 'entered' ? (
                    <EnteredTab />
                ) : tab === 'teams' ? (
                    <TeamsTab />
                ) : tab === 'archived' ? (
                    <ArchivedTab />
                ) : (
                    <>
                        <DraftEvents />
                        <HostingTab />
                    </>
                )}
            </div>
        </div>
    );
};
