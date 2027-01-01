import { useRef, useState } from 'react';
import { convertListedEvent } from 'services/events';
import type { ConversionForm, ConvertedEvent } from 'services/events';
import { getApiErrorMessage, getFieldErrors } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { NOTHING_REFUSED, stillRefused } from '../EventForm/refusedFields';

export type Converting =
    | { state: 'idle' }
    | { state: 'converting' }
    | { state: 'converted' }
    /** The event is still listed, as it was. */
    | { state: 'refused'; message: string };

const FIX_WHAT_IS_LISTED = "Your event wasn't converted. Fix what's listed above, then try again.";

/** Converts the event, once. After a refusal, a field's problem goes away once its value changes. */
export const useConversion = (eventId: string, values: ConversionForm) => {
    const [converting, setConverting] = useState<Converting>({ state: 'idle' });
    const [refusal, setRefusal] = useState(NOTHING_REFUSED);
    // Set at once, unlike state, so a second press can't convert again.
    const isSent = useRef(false);

    const errors: FieldError[] = stillRefused(refusal, values);

    const refuse = () => setConverting({ state: 'refused', message: FIX_WHAT_IS_LISTED });

    /** Null if it wasn't converted, or if that's already under way. */
    const send = async (): Promise<ConvertedEvent | null> => {
        if (isSent.current) return null;
        isSent.current = true;
        setConverting({ state: 'converting' });
        try {
            const converted = await convertListedEvent(eventId, values);
            setConverting({ state: 'converted' });
            return converted;
        } catch (error) {
            isSent.current = false;
            const found = getFieldErrors(error);
            setRefusal({ errors: found, sent: values });
            setConverting({
                state: 'refused',
                message: found.length > 0 ? FIX_WHAT_IS_LISTED : whyNotConverted(error),
            });
            return null;
        }
    };

    /** Once the host moves on from a refusal, it's no longer about what's on screen. */
    const forgetRefusal = () => setConverting((now) => (now.state === 'refused' ? { state: 'idle' } : now));

    return { converting, errors, send, refuse, forgetRefusal };
};

const whyNotConverted = (error: unknown): string => {
    const status = apiErrorStatus(error);
    return status === undefined || status >= 500
        ? "We didn't hear back, so we can't tell if your event was converted. Try again: it won't be converted twice."
        : getApiErrorMessage(error);
};
