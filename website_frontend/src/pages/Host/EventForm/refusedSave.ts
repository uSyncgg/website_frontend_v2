import { getApiErrorMessage } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import type { FieldProblems } from './savedFields';

// What to tell the host when a published event's changes couldn't be saved.

/** A field can have several problems. */
export const problemsByField = (errors: FieldError[]): FieldProblems =>
    Object.fromEntries(
        errors.map(({ field }) => [
            field,
            { reason: errors.flatMap((error) => (error.field === field ? [error.message] : [])).join(' ') },
        ]),
    );

/** For a failure that isn't about one of the fields. */
export const whyNotSaved = (error: unknown): string => {
    const status = apiErrorStatus(error);
    return status === undefined || status >= 500
        ? "We didn't hear back, so your changes may not be saved. Try again."
        : `Your changes weren't saved. ${getApiErrorMessage(error)}`;
};
