import { Fragment, useEffect, useState } from 'react';
import { getEventAddress } from 'services/addresses';
import type { EventAddress } from 'services/addresses';
import { moveHostedLan } from 'services/brackets';
import type { HostedEvent } from 'services/brackets';
import { getFieldErrors } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { localStartIn } from 'utils/zonedTime';
import { AddressField, addressProblem } from './EventForm/AddressField';
import { blankEventForm } from './EventForm/eventForm';
import type { EventForm } from './EventForm/eventForm';
import { heldPick, publishedPick, useHeldPick } from './EventForm/heldPick';
import { KeptStartTime } from './EventForm/StartFields';
import { HostedEventCard } from './HostedEventCard';
import styles from './Host.module.css';
import { useCardSave } from './useCardSave';

type Loaded = EventAddress | 'loading' | 'failed';

/** A hosted LAN's address, which only the people running it see, and a new one to pick. */
export const EditHostedAddress = ({ event }: { event: HostedEvent }) => {
    const [loaded, setLoaded] = useState<Loaded>('loading');
    useEffect(() => {
        let isOpen = true;
        getEventAddress(event.id).then(
            (address) => isOpen && setLoaded(address),
            () => isOpen && setLoaded('failed'),
        );
        return () => {
            isOpen = false;
        };
    }, [event.id]);

    if (loaded === 'loading') return null;
    if (loaded === 'failed') {
        return (
            <section className={styles.card} aria-label="Venue">
                <h2 className={styles.sectionTitle}>Venue</h2>
                <p className={styles.fieldError} role="alert">
                    We couldn't load the address. Refresh the page to change it.
                </p>
            </section>
        );
    }
    return <AddressCard event={event} current={loaded} onMoved={setLoaded} />;
};

const SAVED_BUT_NOT_LOADED =
    "Saved, but we couldn't load the event again. This page may show its old place and start until you refresh it.";

const PICK_FIELDS = ['address', 'reference'] as const;

type AddressCardProps = { event: HostedEvent; current: EventAddress; onMoved: (address: EventAddress) => void };

const AddressCard = ({ event, current, onMoved }: AddressCardProps) => {
    const [typed, setTyped] = useState<Partial<EventForm>>({});
    const [moves, setMoves] = useState(0);
    const [isOutOfDate, setIsOutOfDate] = useState(false);
    const fields = { ...placeFields(event, current), ...typed };
    const picked = heldPick({ ...blankEventForm({ hostProfile: '' }), ...fields });
    const cardSave = useCardSave(picked ?? {}, {
        fields: PICK_FIELDS,
        refusedFields: refusedAddress,
        // A problem with the pick or with the address is put right by changing either.
        fieldsAbout: () => PICK_FIELDS,
    });

    const save = async () => {
        if (!picked) return;
        const { address, isReloaded } = await moveHostedLan(event.id, picked);
        onMoved(address);
        setIsOutOfDate(!isReloaded);
        setTyped({});
        setMoves((count) => count + 1);
    };
    return (
        <HostedEventCard
            event={event}
            title="Venue"
            saveLabel="Save address"
            fields={fields}
            onEdit={(changes) => setTyped((before) => ({ ...before, ...changes }))}
            hasChanges={picked !== null}
            cardSave={cardSave}
            onSave={save}
            savedText={isOutOfDate ? SAVED_BUT_NOT_LOADED : undefined}
        >
            {!current.address && event.venue && (
                <p className={styles.muted}>{event.venue}. It stays until you save a new address.</p>
            )}
            {/* Anew once it has moved, as the start's note compares with the timezone before it. */}
            <Fragment key={`${moves} ${event.timezone}`}>
                <PickedAddress />
                <KeptStartTime />
            </Fragment>
            <p className={styles.muted}>
                Everyone entered will be notified of a new address. They only see its city and state.
                {/* Without a timezone, nobody knows which local time was meant, so the API keeps the moment. */}
                {event.timezone && ' In another timezone, the local start time stays the same.'}
            </p>
        </HostedEventCard>
    );
};

const PickedAddress = () => <AddressField onPick={useHeldPick()} isPickOnly />;

const placeFields = (
    { startsAt, timezone }: HostedEvent,
    { address, matchedAddress }: EventAddress,
): Partial<EventForm> => {
    const start = timezone ? localStartIn(startsAt, timezone) : null;
    return {
        address: address ?? '',
        addressPick: publishedPick({ address, matchedAddress, timezone }),
        venueTimezone: timezone ?? '',
        ...(start ? { startDate: start.date, startTime: start.time } : {}),
    };
};

/** The API looks the picked match up again, and says 503 for nothing else. */
const refusedAddress = (error: unknown): FieldError[] =>
    apiErrorStatus(error) === 503
        ? [{ field: 'reference', message: addressProblem(error, { isPickOnly: true }).message }]
        : getFieldErrors(error);
