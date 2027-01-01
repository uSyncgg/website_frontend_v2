import { useState } from 'react';
import { canChangeDetails, saveHostedDetails } from 'services/brackets';
import type { HostedDetails, HostedEvent } from 'services/brackets';
import { getFieldErrors, getRefusedFields } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { EditHostedAddress } from './EditHostedAddress';
import { NameField } from './EventForm/basicsFields';
import { DescriptionField } from './EventForm/DetailsStep';
import { keysIn } from './EventForm/savedFields';
import { HostedEventCard } from './HostedEventCard';
import { UnsavedCards } from './UnsavedCards';
import { useCardSave } from './useCardSave';

/** What its host can fix about a hosted event on its manage page, for as long as it can change. */
export const EditHostedDetails = ({ event }: { event: HostedEvent }) => {
    if (!canChangeDetails(event)) return null;
    return (
        <UnsavedCards>
            <NameAndDescription event={event} />
            {event.eventType === 'lan' && <EditHostedAddress event={event} />}
        </UnsavedCards>
    );
};

type TypedDetails = Partial<Pick<HostedEvent, 'name' | 'description'>>;

const NameAndDescription = ({ event }: { event: HostedEvent }) => {
    // Only what was typed, so the rest follows the event when someone else changes it.
    const [typed, setTyped] = useState<TypedDetails>({});
    const changes = detailChanges(event, typed);
    const cardSave = useCardSave(changes, { fields: ['name', 'description'], refusedFields: refusedDetails });

    const save = async () => {
        await saveHostedDetails(event.id, changes);
        setTyped({});
    };

    return (
        <HostedEventCard
            event={event}
            title="Name & description"
            saveLabel="Save name & description"
            fields={{ name: event.name, description: event.description, ...typed }}
            onEdit={({ name, description }) =>
                setTyped((before) => ({
                    ...before,
                    ...(name === undefined ? {} : { name }),
                    ...(description === undefined ? {} : { description }),
                }))
            }
            hasChanges={keysIn(changes).length > 0}
            cardSave={cardSave}
            onSave={save}
        >
            <NameField />
            <DescriptionField />
        </HostedEventCard>
    );
};

const detailChanges = (event: HostedEvent, { name, description }: TypedDetails): HostedDetails => {
    const changes: HostedDetails = {};
    // The API says what's wrong with no name, but only its type with an empty one.
    if (name !== undefined && name.trim() !== event.name) changes.name = name.trim() || null;
    if (description !== undefined && description !== event.description) changes.description = description;
    return changes;
};

/** Moderation refuses a hosted event's name the way a field's own type does. */
const refusedDetails = (error: unknown): FieldError[] => [...getFieldErrors(error), ...getRefusedFields(error)];
