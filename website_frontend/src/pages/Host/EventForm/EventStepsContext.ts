import { createContext, useContext } from 'react';
import type { StepName } from 'utils/eventFormUrl';
import type { Step } from './steps';
import type { EventAdmins } from './useEventAdmins';

/** What the last step does with the event, as the steps before it word it. */
export type FinishWords = { verb: string; past: string; doing: string };

export const PUBLISHING: FinishWords = { verb: 'publish', past: 'published', doing: 'Publishing' };
export const CONVERTING: FinishWords = { verb: 'convert', past: 'converted', doing: 'Converting' };

/** What the steps need besides their fields, whether they post an event or convert one that's listed. */
export type EventSteps = {
    steps: Step[];
    /** The address of a step of this event, or of a field on it. */
    stepUrl: (step: StepName, field?: string) => string;
    admins: EventAdmins;
    finishWords: FinishWords;
    isFinishing: boolean;
    /** Keeps what's typed before a link leads away. Null if it can't be kept, so the link opens beside the form. */
    saveBeforeLeaving: (() => Promise<void>) | null;
};

export const EventStepsContext = createContext<EventSteps | null>(null);

export const useEventSteps = (): EventSteps => {
    const eventSteps = useContext(EventStepsContext);
    if (!eventSteps) throw new Error('useEventSteps must be used inside a form with steps');
    return eventSteps;
};
