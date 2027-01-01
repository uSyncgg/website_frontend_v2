import { createContext, useContext } from 'react';
import type { EventForm } from './eventForm';
import type { FieldName, FieldProblems } from './savedFields';

/** What the form's fields need, whether they're saved to a Draft Event or to a published one. */
export type EventFields = {
    form: EventForm;
    edit: (changes: Partial<EventForm>) => void;
    /** Why a field can't be saved as it is, for the ones to tell the host about. */
    problems: FieldProblems;
    /** Why a field can't be changed at all. */
    locked: Partial<Record<FieldName, string>>;
};

export const EventFieldsContext = createContext<EventFields | null>(null);

export const useEventFields = (): EventFields => {
    const fields = useContext(EventFieldsContext);
    if (!fields) throw new Error("useEventFields must be used around an event's fields");
    return fields;
};
