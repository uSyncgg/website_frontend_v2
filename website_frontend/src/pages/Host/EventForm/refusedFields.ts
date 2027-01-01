import { getApiErrorMessage } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { formField } from './publishProblems';
import { isSameValue } from './savedFields';
import type { FieldProblems } from './savedFields';

// What the API refused about a form that's sent as a whole.

/** What it refused, and what it was sent. */
export type Refusal = { errors: FieldError[]; sent: object };

export const NOTHING_REFUSED: Refusal = { errors: [], sent: {} };

const onlyItself = (field: string): readonly string[] => [field];

/**
 * A problem goes away once the value it's about changes. `fieldsAbout` names every field that can put one right,
 * where that's more than its own.
 */
export const stillRefused = ({ errors, sent }: Refusal, now: object, fieldsAbout = onlyItself): FieldError[] =>
    errors.filter(({ field }) =>
        fieldsAbout(field).every((name) => isSameValue(name, valueIn(now, name), valueIn(sent, name))),
    );

const valueIn = (values: object, field: string): unknown =>
    new Map<string, unknown>(Object.entries(values)).get(formField(field));

/** Each field's problems as one, to show beside it. */
export const problemsByField = (errors: FieldError[]): FieldProblems =>
    Object.fromEntries(
        errors.map(({ field }) => [
            formField(field),
            {
                reason: errors
                    .filter((error) => formField(error.field) === formField(field))
                    .map(({ message }) => message)
                    .join(' '),
            },
        ]),
    );

/** Why a published event's changes weren't saved, when that isn't about one of its fields. */
export const whyNotSaved = (error: unknown): string => {
    const status = apiErrorStatus(error);
    return status === undefined || status >= 500
        ? "We didn't hear back, so your changes may not be saved. Try again."
        : `Your changes weren't saved. ${getApiErrorMessage(error)}`;
};
