import { useRef, useState } from 'react';
import type { FieldError } from 'utils/apiError';
import { NOTHING_REFUSED, problemsByField, stillRefused, whyNotSaved } from './EventForm/refusedFields';
import type { FieldName } from './EventForm/savedFields';

type CardSaveState =
    | { state: 'idle' | 'saving' | 'saved' }
    /** `message` is about the save as a whole. '' if every problem is with a field. */
    | { state: 'refused'; message: string };

type CardFields = {
    /** The ones on the card. A problem with any other is about the save as a whole. */
    fields: readonly FieldName[];
    /** Reads the API's problems with fields from an error. */
    refusedFields: (error: unknown) => FieldError[];
    /** As for stillRefused. */
    fieldsAbout?: (field: string) => readonly string[];
};

/** Saves a few fields of a published event by themselves. `changes` is what a save would send now. */
export const useCardSave = (changes: object, { fields, refusedFields, fieldsAbout }: CardFields) => {
    const [saving, setSaving] = useState<CardSaveState>({ state: 'idle' });
    const [refusal, setRefusal] = useState(NOTHING_REFUSED);
    const isSaving = useRef(false);

    const save = async (send: () => Promise<void>) => {
        if (isSaving.current) return;
        isSaving.current = true;
        setSaving({ state: 'saving' });
        setRefusal(NOTHING_REFUSED);
        try {
            await send();
            setSaving({ state: 'saved' });
        } catch (error) {
            const errors = refusedFields(error).filter(({ field }) => fields.some((name) => name === field));
            setRefusal({ errors, sent: changes });
            setSaving({ state: 'refused', message: errors.length > 0 ? '' : whyNotSaved(error) });
        } finally {
            isSaving.current = false;
        }
    };

    return {
        saving,
        problems: problemsByField(stillRefused(refusal, changes, fieldsAbout)),
        save,
        /** What was said about the last save isn't about what's typed now. */
        edited: () => setSaving({ state: 'idle' }),
    };
};

export type CardSave = ReturnType<typeof useCardSave>;
