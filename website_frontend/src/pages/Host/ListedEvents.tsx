import { useId } from 'react';
import { Link } from 'react-router';
import { FaCalendarAlt } from 'react-icons/fa';
import type { OwnListedEvent, OwnListedEvents } from 'hooks/useOwnListedEvents';
import { convertListedEventUrl, editListedEventUrl, manageEventUrl } from 'routes/routePaths';
import { eventPageUrl } from 'utils/eventPageUrl';
import { dateText, LISTED_TYPE_LABELS } from 'utils/listedEvents';
import { StageChip } from './hostShared';
import { useListedEventActions } from './ListedEventActions';
import type { AskListedEventAction } from './ListedEventActions';
import styles from './Host.module.css';

type ListedEventCardProps = {
    event: OwnListedEvent;
    onAct: AskListedEventAction;
    /** Under Archived the card is among hosted and played ones, with no heading of their own above them. */
    inArchive?: boolean;
};

export const ListedEventCard = ({ event, onAct, inArchive = false }: ListedEventCardProps) => {
    const pageUrl = eventPageUrl(event);
    const { canEdit, bracketId } = event;
    const hasActions =
        pageUrl ||
        canEdit ||
        bracketId ||
        event.canCreateBracket ||
        event.canConvert ||
        event.canCancel ||
        event.canDelete;
    const Card = inArchive ? 'div' : 'li';
    const Name = inArchive ? 'h2' : 'h3';
    return (
        <Card className={styles.eventCard}>
            <div className={styles.eventCardTop}>
                <div>
                    <Name className={styles.eventName}>{event.name}</Name>
                    <p className={styles.eventGame}>
                        {[event.game, LISTED_TYPE_LABELS[event.eventType]].filter(Boolean).join(' · ')}
                    </p>
                </div>
                <div className={styles.btnRow}>
                    {inArchive && <span className={styles.chip}>Listed</span>}
                    <StageChip stage={event.stage} />
                </div>
            </div>
            <div className={styles.metaRow}>
                <span>
                    <FaCalendarAlt aria-hidden="true" /> <span>{dateText(event)}</span>
                </span>
            </div>
            {event.cantConvertReason && <p className={styles.muted}>{event.cantConvertReason}</p>}
            {hasActions && (
                <div className={styles.eventCardActions}>
                    {pageUrl && (
                        <Link
                            to={pageUrl}
                            className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                            aria-label={`${event.name} event page`}
                        >
                            Event page
                        </Link>
                    )}
                    {canEdit && (
                        <Link
                            to={editListedEventUrl(event.id)}
                            className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                            aria-label={`Edit ${event.name}`}
                        >
                            Edit
                        </Link>
                    )}
                    {bracketId && (
                        <Link
                            to={manageEventUrl(bracketId)}
                            className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                            aria-label={`Manage bracket of ${event.name}`}
                        >
                            Manage bracket
                        </Link>
                    )}
                    {event.canCreateBracket && (
                        <button
                            type="button"
                            className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                            aria-label={`Create bracket for ${event.name}`}
                            onClick={() => onAct(event, 'createBracket')}
                        >
                            Create bracket
                        </button>
                    )}
                    {event.canConvert && (
                        <Link
                            to={convertListedEventUrl(event.id)}
                            className={`${styles.secondaryBtn} ${styles.smallBtn}`}
                            aria-label={`Convert ${event.name} to Hosted`}
                        >
                            Convert to Hosted
                        </Link>
                    )}
                    {event.canCancel && (
                        <button
                            type="button"
                            className={`${styles.dangerBtn} ${styles.smallBtn}`}
                            aria-label={`Cancel ${event.name}`}
                            onClick={() => onAct(event, 'cancel')}
                        >
                            Cancel
                        </button>
                    )}
                    {event.canDelete && (
                        <button
                            type="button"
                            className={`${styles.dangerBtn} ${styles.smallBtn}`}
                            aria-label={`Delete ${event.name}`}
                            onClick={() => onAct(event, 'delete')}
                        >
                            Delete
                        </button>
                    )}
                </div>
            )}
        </Card>
    );
};

export const ListedEvents = ({ list }: { list: OwnListedEvents }) => {
    const titleId = useId();
    const { events, loading, error, hasMore, loadMore, reload } = list;
    const { ask, doneNotice, dialog } = useListedEventActions(reload);
    if (events.length === 0 && !error && !doneNotice) return null;

    const loadedNone = events.length === 0;
    return (
        <section className={styles.dashboardSection} aria-labelledby={titleId}>
            <h2 id={titleId} className={styles.sectionTitle}>
                Listed events
            </h2>
            {doneNotice}
            <ul className={`${styles.eventGrid} ${styles.plainList}`}>
                {events.map((event) => (
                    <ListedEventCard key={event.id} event={event} onAct={ask} />
                ))}
            </ul>
            {error && (
                <p role="alert" className={styles.fieldError}>
                    {error}
                </p>
            )}
            {(hasMore || (error && loadedNone)) && (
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
            {dialog}
        </section>
    );
};
