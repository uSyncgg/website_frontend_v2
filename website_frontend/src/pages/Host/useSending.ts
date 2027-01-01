import { useRef, useState } from 'react';
import { getFieldErrors } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { NOTHING_REFUSED, stillRefused } from './EventForm/refusedFields';

export type Sending =
    | { state: 'idle' | 'sending' | 'sent' }
    /** `message` is about what was sent as a whole. '' if every problem is with a field. */
    | { state: 'refused'; message: string };

type SendingOptions = {
    /** What to say of a refusal, given its problems with fields. */
    refusalText: (error: unknown, errors: FieldError[]) => string;
    /** Reads the API's problems with fields from an error. */
    refusedFields?: (error: unknown) => FieldError[];
    /** As for stillRefused. */
    fieldsAbout?: (field: string) => readonly string[];
};

/**
 * Sends a form as a whole, once at a time, and keeps what was refused about it until the values it's about change.
 * `values` is what would be sent now.
 */
export const useSending = (
    values: object,
    { refusalText, refusedFields = getFieldErrors, fieldsAbout }: SendingOptions,
) => {
    const [sending, setSending] = useState<Sending>({ state: 'idle' });
    const [refusal, setRefusal] = useState(NOTHING_REFUSED);
    // Set at once, unlike state, so a second press can't send it again.
    const isLocked = useRef(false);

    /** The answer. Null if it was refused, is already on its way, or was sent and `reset` hasn't been called since. */
    const send = async <Answer>(request: () => Promise<Answer>): Promise<Answer | null> => {
        if (isLocked.current) return null;
        isLocked.current = true;
        setSending({ state: 'sending' });
        try {
            const answer = await request();
            setSending({ state: 'sent' });
            return answer;
        } catch (error) {
            const errors = refusedFields(error);
            setRefusal({ errors, sent: values });
            setSending({ state: 'refused', message: refusalText(error, errors) });
            isLocked.current = false;
            return null;
        }
    };

    return {
        sending,
        errors: stillRefused(refusal, values, fieldsAbout),
        send,
        /** Refuses it on the page, before it's sent. */
        refuse: (message: string) => setSending({ state: 'refused', message }),
        /** What was said about the last try isn't about what's there now. Its problems with fields stay. */
        reset: () => {
            isLocked.current = false;
            setSending({ state: 'idle' });
        },
        forgetErrors: () => setRefusal(NOTHING_REFUSED),
    };
};
