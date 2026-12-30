import { useId } from 'react';
import { Link } from 'react-router';
import { FaCalendarAlt } from 'react-icons/fa';
import { findGameByApiName } from 'data/games';
import type { OwnListedEvent, OwnListedEvents } from 'hooks/useOwnListedEvents';
import { buildEventPath } from 'utils/eventPaths';
import { formatDate } from './hostShared';
import styles from './Host.module.css';

const TYPE_LABELS: Record<OwnListedEvent['eventType'], string> = {
    league: 'League',
    lan: 'LAN',
    tournament: 'Tournament',
    convention: 'Convention',
};

const STAGE_LABELS: Record<OwnListedEvent['stage'], string> = {
    upcoming: 'Upcoming',
    underway: 'Underway',
    complete: 'Complete',
    cancelled: 'Cancelled',
};

// Null for a listed tournament, which has no page yet (home-repository#175).
const eventPageUrl = ({ eventType, game, path }: OwnListedEvent): string | null => {
    if (eventType === 'lan' || eventType === 'convention') return buildEventPath('/lans', path);
    const leagues = eventType === 'league' && game ? findGameByApiName(game)?.sections.leagues : undefined;
    return leagues ? buildEventPath(leagues.path, path) : null;
};

// Both days are read as UTC midnights, so the viewer's own timezone can't move them.
const DAYS = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const dayIn = (timezone: string, startsAt: string): string => {
    const parts = new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: timezone,
    }).formatToParts(new Date(startsAt));
    const valueOf = (type: 'year' | 'month' | 'day') => parts.find((part) => part.type === type)?.value;
    return `${valueOf('year')}-${valueOf('month')}-${valueOf('day')}`;
};

// A tournament is played online, so its start is in the viewer's own time. The others are days where the event is.
const dateText = ({ eventType, startsAt, endDate, timezone }: OwnListedEvent): string => {
    if (startsAt === null || timezone === null) return 'No dates set';
    if (eventType === 'tournament') return formatDate(startsAt);
    const firstDay = dayIn(timezone, startsAt);
    return DAYS.formatRange(new Date(firstDay), new Date(endDate ?? firstDay));
};

const ListedEventCard = ({ event }: { event: OwnListedEvent }) => {
    const pageUrl = eventPageUrl(event);
    return (
        <li className={styles.eventCard}>
            <div className={styles.eventCardTop}>
                <div>
                    <h3 className={styles.eventName}>{event.name}</h3>
                    <p className={styles.eventGame}>
                        {[event.game, TYPE_LABELS[event.eventType]].filter(Boolean).join(' · ')}
                    </p>
                </div>
                <span className={`${styles.chip} ${styles[`stage_${event.stage}`]}`}>{STAGE_LABELS[event.stage]}</span>
            </div>
            <div className={styles.metaRow}>
                <span>
                    <FaCalendarAlt aria-hidden="true" /> <span>{dateText(event)}</span>
                </span>
            </div>
            {pageUrl && (
                <div className={styles.eventCardActions}>
                    <Link
                        to={pageUrl}
                        className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                        aria-label={`${event.name} event page`}
                    >
                        Event page
                    </Link>
                </div>
            )}
        </li>
    );
};

// The Hosting tab's "Listed events" section. It's left out for a host who has none.
export const ListedEvents = ({ list }: { list: OwnListedEvents }) => {
    const titleId = useId();
    const { events, loading, error, hasMore, loadMore } = list;
    if (events.length === 0 && !error) return null;

    const loadedNone = events.length === 0;
    return (
        <section className={styles.dashboardSection} aria-labelledby={titleId}>
            <h2 id={titleId} className={styles.sectionTitle}>
                Listed events
            </h2>
            <ul className={`${styles.eventGrid} ${styles.plainList}`}>
                {events.map((event) => (
                    <ListedEventCard key={event.id} event={event} />
                ))}
            </ul>
            {error && (
                <p role="alert" className={styles.fieldError}>
                    {error}
                </p>
            )}
            {(hasMore || loadedNone) && (
                <div className={styles.btnRow} style={{ justifyContent: 'center', marginTop: '1rem' }}>
                    <button
                        type="button"
                        className={styles.ghostBtn}
                        disabled={loading}
                        onClick={() => void loadMore()}
                    >
                        {loading ? 'Loading…' : loadedNone ? 'Try again' : 'Load more'}
                    </button>
                </div>
            )}
        </section>
    );
};
