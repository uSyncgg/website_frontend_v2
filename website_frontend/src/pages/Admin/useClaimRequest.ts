import { useState } from 'react';
import { getApiErrorMessage } from 'utils/apiError';
import { isUnanswered } from 'utils/apiErrorStatus';

/** What a review did, to tell staff once the lists have reloaded. */
export type Outcome = { text: string; isProblem: boolean };

type Review = 'approved' | 'rejected' | 'undone' | 'taken back';

export type ClaimRequest = {
    /** The review being sent, so no other can start. */
    sending: Review | null;
    /** Why the last one may not have arrived. */
    error: string;
    /** `outcome` is what to say once it worked. */
    send: (request: () => Promise<unknown>, review: { happened: Review; outcome: string }) => Promise<void>;
};

/**
 * Sends a review of one claim. `reviewed` is what it's about, such as "ace's claim for Frag Fest". `onReviewed` also
 * runs when it's refused, as something has changed since the list was loaded, such as another staff member's review.
 * That's why it isn't useSending, which keeps a refusal on the form.
 */
export const useClaimRequest = (reviewed: string, onReviewed: (outcome: Outcome) => Promise<void>): ClaimRequest => {
    const [sending, setSending] = useState<Review | null>(null);
    const [error, setError] = useState('');

    const send: ClaimRequest['send'] = async (request, { happened, outcome }) => {
        setSending(happened);
        setError('');
        try {
            await request();
        } catch (failure) {
            const message = getApiErrorMessage(failure);
            if (isUnanswered(failure)) {
                setError(`${message} Reload the page to check whether it was ${happened}.`);
            } else {
                await onReviewed({ text: `${reviewed} wasn't ${happened}: ${message}`, isProblem: true });
            }
            setSending(null);
            return;
        }
        await onReviewed({ text: outcome, isProblem: false });
    };
    return { sending, error, send };
};
