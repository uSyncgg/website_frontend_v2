import { useRef, useState } from 'react';
import { saveListing } from 'services/events';
import type { ListingToEdit } from 'services/events';
import { getApiErrorMessage, getFieldErrors } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { NOTHING_REFUSED, problemsByField, stillRefused } from '../EventForm/refusedFields';
import { keysIn } from '../EventForm/savedFields';
import type { FieldProblems } from '../EventForm/savedFields';
import type { ListingEdit } from './listingForm';

export type SaveState =
    | { state: 'idle' }
    | { state: 'saving' }
    /** `message` is about the save as a whole. '' if every problem is with a field. */
    | { state: 'refused'; message: string };

/**
 * Saves an edit of a listed event, and says what's wrong with it. Nothing is wrong until the owner presses Save:
 * after that, a problem goes away once what it's about changes.
 */
export const useListingSave = (listing: ListingToEdit, { changes, problems }: ListingEdit, onSaved: () => void) => {
    const [saving, setSaving] = useState<SaveState>({ state: 'idle' });
    const [hasTried, setHasTried] = useState(false);
    const [refusal, setRefusal] = useState(NOTHING_REFUSED);
    const isSaving = useRef(false);

    const shown: FieldProblems = {
        ...problemsByField(stillRefused(refusal, changes)),
        ...(hasTried ? problems : {}),
    };

    /** False if something the owner typed can't be sent, which then shows. */
    const canSend = (): boolean => {
        setHasTried(true);
        setRefusal(NOTHING_REFUSED);
        const isReady = keysIn(problems).length === 0;
        setSaving(isReady ? { state: 'idle' } : { state: 'refused', message: '' });
        return isReady;
    };

    const send = async () => {
        if (isSaving.current) return;
        isSaving.current = true;
        setSaving({ state: 'saving' });
        try {
            await saveListing(listing.id, changes);
        } catch (error) {
            const errors = getFieldErrors(error);
            setRefusal({ errors, sent: changes });
            setSaving({ state: 'refused', message: errors.length > 0 ? '' : whyNotSaved(error) });
            isSaving.current = false;
            return;
        }
        onSaved();
    };

    return { saving, problems: shown, canSend, send };
};

const whyNotSaved = (error: unknown): string => {
    const status = apiErrorStatus(error);
    return status === undefined || status >= 500
        ? "We didn't hear back, so your changes may not be saved. Try again."
        : `Your changes weren't saved. ${getApiErrorMessage(error)}`;
};
