import { createContext, useContext } from 'react';
import type { OwnProfileSummary } from 'utils/profiles';
import type { EventFormSession, EventFormSnapshot } from './eventFormSession';

export type OpenEventForm = EventFormSnapshot &
    Pick<EventFormSession, 'edit' | 'withDraft' | 'adopt'> & {
        /** Who the event is posted as. */
        host: OwnProfileSummary;
    };

export const EventFormContext = createContext<OpenEventForm | null>(null);

/** The event being filled in, for the steps and their fields. */
export const useEventForm = (): OpenEventForm => {
    const openForm = useContext(EventFormContext);
    if (!openForm) throw new Error('useEventForm must be used inside an open event form');
    return openForm;
};
