import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useCurrentUser } from 'hooks';
import { useAsync } from 'hooks/useEvents';
import { deleteEventDraft, listEventDrafts } from 'services/eventDrafts';
import type { DraftEvent } from 'services/eventDrafts';
import { getApiErrorMessage, getLoadErrorMessage, isNotFound } from 'utils/apiError';
import { canStartAnother, draftEventName, timeLeftLabel } from 'utils/draftEvents';
import { createEventUrl } from 'routes/routePaths';
import { canPostEvents } from 'utils/profiles';
import { formatDate } from 'utils/formatDate';
import { Modal } from './hostShared';
import styles from './DraftEvents.module.css';
import hostStyles from './Host.module.css';

/** The Hosting tab's "Draft Events", for a host profile. Nothing when there are none. */
export const DraftEvents = () => {
    const { defaultProfile } = useCurrentUser();
    return canPostEvents(defaultProfile) ? <DraftEventsSection /> : null;
};

const DraftEventsSection = () => {
    const [attempt, setAttempt] = useState(0);
    const { data, error } = useAsync(listEventDrafts, [attempt]);
    const [deletedIds, setDeletedIds] = useState<string[]>([]);
    const [deleting, setDeleting] = useState<DraftEvent | null>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const drafts = data?.filter(({ id }) => !deletedIds.includes(id)) ?? [];

    if (!error && drafts.length === 0) return null;

    const takeOffList = ({ id }: DraftEvent) => {
        setDeletedIds((ids) => [...ids, id]);
        setDeleting(null);
        // The button that had focus is gone.
        heading.current?.focus();
    };

    return (
        <>
            <section className={styles.section} aria-labelledby="draft-events">
                <h2
                    id="draft-events"
                    ref={heading}
                    tabIndex={-1}
                    className={`${hostStyles.sectionTitle} ${styles.heading}`}
                >
                    Draft Events
                </h2>
                {error ? (
                    <div role="alert">
                        <p className={hostStyles.muted}>
                            {getLoadErrorMessage(error, "We couldn't load your Draft Events.")}
                        </p>
                        <button
                            type="button"
                            className={`${hostStyles.ghostBtn} ${hostStyles.smallBtn}`}
                            onClick={() => setAttempt(attempt + 1)}
                        >
                            Try again
                        </button>
                    </div>
                ) : (
                    <>
                        {!canStartAnother(drafts) && (
                            <p className={styles.limit} role="status">
                                You have {drafts.length} Draft Events, the most you can have. Publish or delete one to
                                start another.
                            </p>
                        )}
                        <ul className={`${hostStyles.eventGrid} ${hostStyles.plainList}`}>
                            {drafts.map((draft) => (
                                <DraftEventCard key={draft.id} draft={draft} onDelete={() => setDeleting(draft)} />
                            ))}
                        </ul>
                    </>
                )}
            </section>
            {deleting && (
                <DeleteDraftEvent
                    draft={deleting}
                    onClose={() => setDeleting(null)}
                    onDeleted={() => takeOffList(deleting)}
                />
            )}
        </>
    );
};

const DraftEventCard = ({ draft, onDelete }: { draft: DraftEvent; onDelete: () => void }) => {
    const name = draftEventName(draft);
    const formUrl = createEventUrl({ draftId: draft.id });
    return (
        <li className={hostStyles.eventCard}>
            <h3 className={`${hostStyles.eventName} ${styles.name}`}>
                <Link to={formUrl}>{name}</Link>
            </h3>
            <div className={hostStyles.metaRow}>
                <span>Last edited {formatDate(draft.updatedAt)}</span>
                <span>{timeLeftLabel(draft)}</span>
            </div>
            <div className={hostStyles.btnRow}>
                <Link
                    to={formUrl}
                    className={`${hostStyles.secondaryBtn} ${hostStyles.smallBtn}`}
                    aria-label={`Resume ${name}`}
                >
                    Resume
                </Link>
                <button
                    type="button"
                    className={`${hostStyles.dangerBtn} ${hostStyles.smallBtn}`}
                    aria-label={`Delete ${name}`}
                    onClick={onDelete}
                >
                    Delete
                </button>
            </div>
        </li>
    );
};

type DeleteDraftEventProps = { draft: DraftEvent; onClose: () => void; onDeleted: () => void };

const DeleteDraftEvent = ({ draft, onClose, onDeleted }: DeleteDraftEventProps) => {
    const [isDeleting, setIsDeleting] = useState(false);
    const [error, setError] = useState('');

    const confirm = async () => {
        setIsDeleting(true);
        setError('');
        try {
            await deleteEventDraft(draft.id);
        } catch (failure) {
            // Already published or deleted somewhere else, so it has no place on the list either.
            if (!isNotFound(failure)) {
                setError(getApiErrorMessage(failure));
                setIsDeleting(false);
                return;
            }
        }
        onDeleted();
    };

    return (
        <Modal title="Delete this Draft Event?" onClose={onClose}>
            <p className={hostStyles.blurb}>
                <strong>{draftEventName(draft)}</strong> and everything you filled in will be deleted. You can't undo
                this.
            </p>
            {error && (
                <p className={hostStyles.fieldError} role="alert">
                    {error}
                </p>
            )}
            <div className={hostStyles.btnRow}>
                <button type="button" className={hostStyles.primaryBtn} autoFocus onClick={onClose}>
                    Keep it
                </button>
                <button
                    type="button"
                    className={hostStyles.dangerBtn}
                    disabled={isDeleting}
                    onClick={() => void confirm()}
                >
                    {isDeleting ? 'Deleting…' : 'Delete Draft Event'}
                </button>
            </div>
        </Modal>
    );
};
