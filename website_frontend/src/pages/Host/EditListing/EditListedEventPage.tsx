import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAsync } from 'hooks/useEvents';
import { useRouteParams } from 'hooks/useRouteParams';
import { eventDashboardUrl, ROUTE_PATHS } from 'routes/routePaths';
import { getListingToEdit } from 'services/events';
import type { ListingToEdit } from 'services/events';
import { getApiErrorMessage, getLoadErrorMessage, isNotFound } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import hostStyles from '../Host.module.css';
import { EditListedEventForm } from './EditListedEventForm';
import { editorFor } from './listingEditors';

/** Where the owner of a listed event changes it. */
export const EditListedEventPage = () => {
    const { eventId } = useRouteParams(ROUTE_PATHS.editListedEvent);
    return (
        <div className={`standardContainer ${hostStyles.page}`}>
            <title>uSync | Edit Your Event</title>
            <meta name="robots" content="noindex, nofollow" />
            <div className={hostStyles.narrow}>
                <div className={hostStyles.pageHeader}>
                    <h1 className={hostStyles.title}>Edit your event</h1>
                </div>
                <ListedEvent key={eventId} eventId={eventId} />
            </div>
        </div>
    );
};

const ListedEvent = ({ eventId }: { eventId: string }) => {
    const [loads, setLoads] = useState(0);
    const [hasSaved, setHasSaved] = useState(false);
    const { data: listing, error } = useAsync(() => getListingToEdit(eventId), [eventId, loads]);
    // Loaded again, as a save can also end the event or change more than what was sent.
    const loadAgain = () => setLoads(loads + 1);

    return (
        <>
            {hasSaved && <SavedNotice key={loads} />}
            {listing ? (
                <OpenListing
                    listing={listing}
                    onEdited={() => setHasSaved(false)}
                    onSaved={() => {
                        setHasSaved(true);
                        loadAgain();
                    }}
                />
            ) : error ? (
                <NotEditable error={error} onTryAgain={loadAgain} />
            ) : (
                <p className={hostStyles.muted}>Loading your event…</p>
            )}
        </>
    );
};

type OpenListingProps = { listing: ListingToEdit; onEdited: () => void; onSaved: () => void };

const OpenListing = ({ listing, ...props }: OpenListingProps) => {
    const editor = editorFor(listing.eventType);
    if (!editor) {
        return (
            <EmptyState title="This event can't be edited here yet">
                <p className={hostStyles.muted}>
                    This type of event can't be edited on the site for now. Contact uSync support to change it.
                </p>
                <DashboardLink />
            </EmptyState>
        );
    }
    return <EditListedEventForm listing={listing} editor={editor} {...props} />;
};

const NotEditable = ({ error, onTryAgain }: { error: unknown; onTryAgain: () => void }) => {
    const status = apiErrorStatus(error);
    if (status === 409) {
        return (
            <EmptyState title="This event can't be edited">
                <p className={hostStyles.muted}>{getApiErrorMessage(error)}</p>
                <DashboardLink />
            </EmptyState>
        );
    }
    if (isNotFound(error)) {
        return (
            <EmptyState title="This event isn't here">
                <p className={hostStyles.muted}>It may have been deleted, or it belongs to another account.</p>
                <DashboardLink />
            </EmptyState>
        );
    }
    return (
        <EmptyState title="We couldn't load your event">
            <p className={hostStyles.muted}>{getLoadErrorMessage(error, 'Check your connection and try again.')}</p>
            <button type="button" className={hostStyles.secondaryBtn} onClick={onTryAgain}>
                Try again
            </button>
        </EmptyState>
    );
};

const SavedNotice = () => {
    const notice = useRef<HTMLDivElement>(null);
    // The Save button that had focus is gone while the event loads again.
    useEffect(() => notice.current?.focus(), []);
    return (
        <div ref={notice} role="status" tabIndex={-1} className={hostStyles.publishedNotice}>
            Your changes are saved.{' '}
            <Link to={eventDashboardUrl('hosting')} className={hostStyles.externalLink}>
                Back to your Event Dashboard
            </Link>
        </div>
    );
};

const DashboardLink = () => (
    <Link to={eventDashboardUrl('hosting')} className={hostStyles.secondaryBtn}>
        Go to your Event Dashboard
    </Link>
);

const EmptyState = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className={hostStyles.emptyState} role="alert">
        <h2 className={hostStyles.sectionTitle}>{title}</h2>
        {children}
    </div>
);
