import { useState } from 'react';
import { saveListing } from 'services/events';
import type { ListingToEdit } from 'services/events';
import { getFieldErrors } from 'utils/apiError';
import { refusedPick } from '../EventForm/AddressField';
import { problemsByField, whyNotSaved } from '../EventForm/refusedFields';
import { keysIn } from '../EventForm/savedFields';
import type { FieldProblems } from '../EventForm/savedFields';
import { useSending } from '../useSending';
import { PLACE_FIELDS } from './listingForm';
import type { ListingEdit } from './listingForm';

/**
 * Saves an edit of a listed event, and says what's wrong with it. Nothing is wrong until the owner presses Save:
 * after that, a problem goes away once what it's about changes.
 */
export const useListingSave = (listing: ListingToEdit, { changes, problems }: ListingEdit, onSaved: () => void) => {
    const [hasTried, setHasTried] = useState(false);
    const sending = useSending(changes, {
        // Only a pick is looked up again.
        refusedFields: changes.reference ? refusedPick : getFieldErrors,
        fieldsAbout,
        refusalText: (error, found) => (found.length > 0 ? '' : whyNotSaved(error)),
    });

    const shown: FieldProblems = { ...problemsByField(sending.errors), ...(hasTried ? problems : {}) };

    /** False if something the owner typed can't be sent, which then shows. */
    const canSend = (): boolean => {
        setHasTried(true);
        sending.forgetErrors();
        const isReady = keysIn(problems).length === 0;
        if (isReady) sending.reset();
        else sending.refuse('');
        return isReady;
    };

    const send = async () => {
        if (await sending.send(() => saveListing(listing.id, changes))) onSaved();
    };

    return { saving: sending.sending, problems: shown, canSend, send };
};

/** What can put a problem with a field right. A new address can also clash with the event's dates. */
const fieldsAbout = (field: string): readonly string[] =>
    field === 'address' ? [...PLACE_FIELDS, 'startsAt', 'endDate'] : [field];
