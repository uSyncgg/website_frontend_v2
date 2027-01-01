import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAsync } from 'hooks/useEvents';
import { useRouteParams } from 'hooks/useRouteParams';
import { eventDashboardUrl, ROUTE_PATHS } from 'routes/routePaths';
import { getListingToEdit } from 'services/events';
import type { ListingToEdit } from 'services/events';
import hostStyles from '../Host.module.css';
import { EmptyState, HostPage } from '../HostPage';
import { DashboardLink, ListedEventUnavailable } from '../ListedEventUnavailable';
import { EditListedEventForm } from './EditListedEventForm';
import { editorFor } from './listingEditors';

/** Where the owner of a listed event changes it. */
export const EditListedEventPage = () => {
    const { eventId } = useRouteParams(ROUTE_PATHS.editListedEvent);
    return (
        <HostPage title="Edit Your Event" heading="Edit your event">
            <ListedEvent key={eventId} eventId={eventId} />
        </HostPage>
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
                <ListedEventUnavailable
                    error={error}
                    refusedTitle="This event can't be edited"
                    onTryAgain={loadAgain}
                />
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
