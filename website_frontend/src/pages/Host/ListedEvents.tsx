import { useId } from 'react';
import { Link } from 'react-router';
import { FaCalendarAlt } from 'react-icons/fa';
import { findGameByApiName } from 'data/games';
import type { OwnListedEvent, OwnListedEvents } from 'hooks/useOwnListedEvents';
import { lanUrl } from 'routes/routePaths';
import { buildEventPath } from 'utils/eventPaths';
import { EVENT_TYPES } from 'utils/hostEvents';
import { localStartIn } from 'utils/zonedTime';
import { formatDate } from './hostShared';
import styles from './Host.module.css';

const TYPE_LABELS: Record<OwnListedEvent['eventType'], string> = { ...EVENT_TYPES, convention: 'Convention' };

const STAGE_LABELS: Record<OwnListedEvent['stage'], string> = {
    upcoming: 'Upcoming',
    underway: 'Underway',
    complete: 'Complete',
    cancelled: 'Cancelled',
};

// Null for a listed tournament, which has no page yet (home-repository#175).
const eventPageUrl = ({ eventType, game, path }: OwnListedEvent): string | null => {
    if (eventType === 'lan' || eventType === 'convention') return lanUrl(path);
    const leagues = eventType === 'league' && game ? findGameByApiName(game)?.sections.leagues : undefined;
    return leagues ? buildEventPath(leagues.path, path) : null;
};

// Both days are read as UTC midnights, so the viewer's own timezone can't move them.
const DAYS = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// A tournament is played online, so its start is in the viewer's own time. The others are days where the event is.
const dateText = ({ eventType, startsAt, endDate, timezone }: OwnListedEvent): string => {
    if (startsAt === null || timezone === null) return 'No dates set';
    if (eventType === 'tournament') return formatDate(startsAt);
    const firstDay = localStartIn(startsAt, timezone).date;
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
