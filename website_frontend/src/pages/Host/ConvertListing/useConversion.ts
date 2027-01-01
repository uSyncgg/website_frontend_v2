import { convertListedEvent } from 'services/events';
import type { ConversionForm } from 'services/events';
import { getApiErrorMessage } from 'utils/apiError';
import { isUnanswered } from 'utils/apiErrorStatus';
import { CONVERTING, fixWhatIsListedText, unansweredText } from '../EventForm/finishWords';
import { useSending } from '../useSending';

const FIX_WHAT_IS_LISTED = fixWhatIsListedText(CONVERTING);

/** Converts the event, once. After a refusal, it's still listed as it was. */
export const useConversion = (eventId: string, values: ConversionForm) => {
    const { sending, errors, send, refuse, reset } = useSending(values, {
        refusalText: (error, found) => (found.length > 0 ? FIX_WHAT_IS_LISTED : whyNotConverted(error)),
    });
    return {
        converting: sending,
        errors,
        /** Null if it wasn't converted, or if that's already under way. */
        send: () => send(() => convertListedEvent(eventId, values)),
        refuse: () => refuse(FIX_WHAT_IS_LISTED),
        /** Once the host moves on from a refusal, it's no longer about what's on screen. */
        forgetRefusal: () => {
            if (sending.state === 'refused') reset();
        },
    };
};

const whyNotConverted = (error: unknown): string =>
    isUnanswered(error) ? unansweredText(CONVERTING) : getApiErrorMessage(error);
