import { createContext, useContext } from 'react';
import type { OwnProfileSummary } from 'utils/profiles';
import type { EventFormSession, EventFormSnapshot } from './eventFormSession';
import type { PublishProblem } from './publishProblems';
import type { Step } from './steps';
import type { EventAdmins } from './useEventAdmins';

export type OpenEventForm = EventFormSnapshot &
    Pick<EventFormSession, 'edit' | 'withDraft' | 'adopt' | 'changeImage'> & {
        /** Who the event is posted as. */
        host: OwnProfileSummary;
        steps: Step[];
        admins: EventAdmins;
        /** What's in the way of publishing, as far as is known. */
        publishProblems: PublishProblem[];
        checkAgain: () => void;
        /** Publishes the event and goes to where the host lands, or stays if it's refused. */
        publish: () => Promise<void>;
    };

export const EventFormContext = createContext<OpenEventForm | null>(null);

/** The event being filled in, for the steps and their fields. */
export const useEventForm = (): OpenEventForm => {
    const openForm = useContext(EventFormContext);
    if (!openForm) throw new Error('useEventForm must be used inside an open event form');
    return openForm;
};
