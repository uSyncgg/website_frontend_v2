import { Link } from 'react-router';
import { ProfileCard } from 'components';
import { useProfileEvents } from 'hooks/useProfileEvents';
import type { ProfileEvent } from 'hooks/useProfileEvents';
import { bracketUrl } from 'routes/routePaths';
import { eventPageUrl } from 'utils/eventPageUrl';
import { EVENT_STAGE_LABELS } from 'utils/eventStage';
import { dateText, isEvent, LISTING_TYPE_LABELS } from 'utils/listedEvents';
import { initials } from './profileGames';
import styles from './Profile.module.css';

/** A row of a profile's public list. The owner's card shows their League Parents and platforms with it too. */
export const EventRow = ({ event }: { event: ProfileEvent }) => {
    const url = event.bracketPublicId === null ? eventPageUrl(event) : bracketUrl(event.bracketPublicId);
    const about = [event.game, LISTING_TYPE_LABELS[event.eventType], event.stage && EVENT_STAGE_LABELS[event.stage]];
    return (
        <li className={styles.game}>
            <div className={styles.emblem} aria-hidden="true">
                {initials(event.name)}
            </div>
            <div>
                <div className={styles.eyebrow}>{about.filter(Boolean).join(' · ')}</div>
                <div className={styles.gameName}>{event.name}</div>
                {isEvent(event) && <div className={styles.location}>{dateText(event)}</div>}
            </div>
            {url && (
                <Link to={url} className={styles.gameLink}>
                    {isEvent(event) ? 'View event' : 'View page'}
                </Link>
            )}
        </li>
    );
};

type EventsCardProps = { profile: { public_id: string; username: string } };

/**
 * The events, League Parents and platforms a host or venue profile runs on uSync, as visitors see them. The owner sees
 * OwnerEventsCard instead.
 */
export const EventsCard = ({ profile }: EventsCardProps) => {
    const { events, loading, error, hasMore, loadMore } = useProfileEvents(profile.public_id);
    const loadedNone = events.length === 0;
    return (
        <ProfileCard title="Events" action={null}>
            {loadedNone && !error && (
                <p className={styles.muted}>
                    {loading ? 'Loading events…' : `${profile.username} doesn't have any events on uSync yet.`}
                </p>
            )}
            {!loadedNone && (
                <ul className={styles.eventList}>
                    {events.map((event) => (
                        <EventRow key={event.id} event={event} />
                    ))}
                </ul>
            )}
            {error && (
                <p role="alert" className={styles.muted}>
                    {error}
                </p>
            )}
            {(hasMore || error) && (
                <div className={styles.loadMore}>
                    <button
                        type="button"
                        className={styles.cardAction}
                        disabled={loading}
                        onClick={() => void loadMore()}
                    >
                        {loading ? 'Loading…' : error ? 'Try again' : 'Load more'}
                    </button>
                </div>
            )}
        </ProfileCard>
    );
};
