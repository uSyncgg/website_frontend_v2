import { useRef, useState } from 'react';
import { saveListing } from 'services/events';
import type { ListingChanges, ListingToEdit } from 'services/events';
import { getApiErrorMessage, getFieldErrors } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { addressProblem } from '../EventForm/AddressField';
import { isSameValue, keysIn } from '../EventForm/savedFields';
import type { FieldProblems } from '../EventForm/savedFields';
import { PLACE_FIELDS } from './listingForm';
import type { ListingEdit } from './listingForm';

export type SaveState =
    | { state: 'idle' }
    | { state: 'saving' }
    /** `message` is about the save as a whole. '' if every problem is with a field. */
    | { state: 'refused'; message: string };

/** What the API refused, and the changes it was about. */
type Refusal = { errors: FieldError[]; sent: ListingChanges };

/**
 * Saves an edit of a listed event, and says what's wrong with it. Nothing is wrong until the owner presses Save:
 * after that, a problem goes away once what it's about changes.
 */
export const useListingSave = (listing: ListingToEdit, { changes, problems }: ListingEdit, onSaved: () => void) => {
    const [saving, setSaving] = useState<SaveState>({ state: 'idle' });
    const [hasTried, setHasTried] = useState(false);
    const [refusal, setRefusal] = useState<Refusal>({ errors: [], sent: {} });
    const isSaving = useRef(false);

    const shown: FieldProblems = {
        ...byField(
            refusal.errors.filter(({ field }) =>
                fieldsAbout(field).every((name) =>
                    isSameValue(name, valueIn(changes, name), valueIn(refusal.sent, name)),
                ),
            ),
        ),
        ...(hasTried ? problems : {}),
    };

    /** False if something the owner typed can't be sent, which then shows. */
    const canSend = (): boolean => {
        setHasTried(true);
        setRefusal({ errors: [], sent: {} });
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
            const errors = isSearchDown(error, changes)
                ? [{ field: 'reference', message: addressProblem(error).message }]
                : getFieldErrors(error);
            setRefusal({ errors, sent: changes });
            setSaving({ state: 'refused', message: errors.length > 0 ? '' : whyNotSaved(error) });
            isSaving.current = false;
            return;
        }
        onSaved();
    };

    return { saving, problems: shown, canSend, send };
};

/** What can put a problem with a field right. A new address can also clash with the event's dates. */
const fieldsAbout = (field: string): readonly string[] =>
    field === 'address' ? [...PLACE_FIELDS, 'startsAt', 'endDate'] : [field];

/** The API looks a picked match up again, and says 503 for nothing else. */
const isSearchDown = (error: unknown, { reference }: ListingChanges): boolean =>
    !!reference && apiErrorStatus(error) === 503;

const valueIn = (changes: ListingChanges, field: string): unknown =>
    new Map<string, unknown>(Object.entries(changes)).get(field);

/** A field can have several problems. */
const byField = (errors: FieldError[]): FieldProblems =>
    Object.fromEntries(
        errors.map(({ field }) => [
            field,
            { reason: errors.flatMap((error) => (error.field === field ? [error.message] : [])).join(' ') },
        ]),
    );

const whyNotSaved = (error: unknown): string => {
    const status = apiErrorStatus(error);
    return status === undefined || status >= 500
        ? "We didn't hear back, so your changes may not be saved. Try again."
        : `Your changes weren't saved. ${getApiErrorMessage(error)}`;
};
