import { useState } from 'react';
import { Link } from 'react-router';
import { useCurrentUser } from 'hooks';
import { useAsync } from 'hooks/useEvents';
import { useRouteParams } from 'hooks/useRouteParams';
import { addProfileUrl, ROUTE_PATHS } from 'routes/routePaths';
import { getConversionStart, getListingToEdit } from 'services/events';
import type { ConversionStart, ListingToEdit } from 'services/events';
import { canHostBrackets, postingProfile } from 'utils/profiles';
import { BracketHostingOff } from '../EventForm/BracketHostingOff';
import hostStyles from '../Host.module.css';
import { EmptyState, HostPage } from '../HostPage';
import { ListedEventUnavailable } from '../ListedEventUnavailable';
import { ConvertListedEventForm } from './ConvertListedEventForm';

/** Where the owner of a listed event turns it into one uSync hosts. */
export const ConvertListedEventPage = () => {
    const { eventId } = useRouteParams(ROUTE_PATHS.convertListedEvent);
    return (
        <HostPage title="Convert to Hosted" heading="Convert to Hosted">
            <EventToConvert key={eventId} eventId={eventId} />
        </HostPage>
    );
};

type Convertible = { start: ConversionStart; event: ListingToEdit };

const loadConvertible = async (eventId: string): Promise<Convertible> => {
    // First, as only this one is refused for an event that can be edited but not converted.
    const start = await getConversionStart(eventId);
    return { start, event: await getListingToEdit(eventId) };
};

const EventToConvert = ({ eventId }: { eventId: string }) => {
    const [loads, setLoads] = useState(0);
    const { data: convertible, error } = useAsync(() => loadConvertible(eventId), [eventId, loads]);

    if (convertible) return <WithHostProfile {...convertible} />;
    if (!error) return <p className={hostStyles.muted}>Loading your event…</p>;
    return (
        <ListedEventUnavailable
            error={error}
            refusedTitle="This event can't be converted"
            onTryAgain={() => setLoads(loads + 1)}
        />
    );
};

const WithHostProfile = ({ start, event }: Convertible) => {
    const { profiles } = useCurrentUser();
    const host = postingProfile(profiles);
    if (!host) {
        return (
            <EmptyState title="You need a host profile to host events">
                <Link to={addProfileUrl('host')} className={hostStyles.secondaryBtn}>
                    Add a host profile
                </Link>
            </EmptyState>
        );
    }
    if (!canHostBrackets(host)) {
        return (
            <EmptyState title="Bracket hosting is off">
                <p className={hostStyles.muted}>
                    <BracketHostingOff />
                </p>
            </EmptyState>
        );
    }
    return (
        <>
            <p className={hostStyles.muted}>
                uSync will run registration and the bracket for <strong>{event.name}</strong>. It keeps its name,
                description, start and page. Nothing changes until you convert it on the last step.
            </p>
            <ConvertListedEventForm start={start} event={event} hostProfile={host.public_id} />
        </>
    );
};
