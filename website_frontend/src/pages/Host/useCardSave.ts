import { useRef, useState } from 'react';
import type { FieldError } from 'utils/apiError';
import { problemsByField, whyNotSaved } from './EventForm/refusedSave';
import { pickFields } from './EventForm/savedFields';
import type { FieldName, FieldProblems } from './EventForm/savedFields';

type CardSaveState =
    | { state: 'idle' | 'saving' | 'saved' }
    /** `message` is about the save as a whole. '' if every problem is with a field. */
    | { state: 'refused'; message: string };

/**
 * Saves a few fields of a published event by themselves, and keeps what was wrong with them.
 *
 * `fields` are the ones on the card, and `refusedFields` reads the API's problems with them from an error.
 */
export const useCardSave = (fields: readonly FieldName[], refusedFields: (error: unknown) => FieldError[]) => {
    const [saving, setSaving] = useState<CardSaveState>({ state: 'idle' });
    const [problems, setProblems] = useState<FieldProblems>({});
    const isSaving = useRef(false);

    const save = async (send: () => Promise<void>) => {
        if (isSaving.current) return;
        isSaving.current = true;
        setSaving({ state: 'saving' });
        setProblems({});
        try {
            await send();
            setSaving({ state: 'saved' });
        } catch (error) {
            const errors = refusedFields(error).filter(({ field }) => fields.some((name) => name === field));
            setProblems(problemsByField(errors));
            setSaving({ state: 'refused', message: errors.length > 0 ? '' : whyNotSaved(error) });
        } finally {
            isSaving.current = false;
        }
    };

    /** What was said about these fields, and about the last save, isn't true any more. */
    const edited = (changed: readonly string[]) => {
        setSaving({ state: 'idle' });
        setProblems((before) => pickFields(before, (field) => !changed.includes(field)));
    };

    return { saving, problems, save, edited };
};

export type CardSave = ReturnType<typeof useCardSave>;
