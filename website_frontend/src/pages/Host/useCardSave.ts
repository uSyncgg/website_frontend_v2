import type { FieldError } from 'utils/apiError';
import { problemsByField, whyNotSaved } from './EventForm/refusedFields';
import type { FieldName } from './EventForm/savedFields';
import { useSending } from './useSending';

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
    const { sending, errors, send, reset, forgetErrors } = useSending(changes, {
        refusedFields: (error) => refusedFields(error).filter(({ field }) => fields.some((name) => name === field)),
        fieldsAbout,
        refusalText: (error, found) => (found.length > 0 ? '' : whyNotSaved(error)),
    });
    return {
        saving: sending,
        problems: problemsByField(errors),
        save: async (request: () => Promise<void>) => {
            forgetErrors();
            await send(request);
        },
        edited: reset,
    };
};

export type CardSave = ReturnType<typeof useCardSave>;
