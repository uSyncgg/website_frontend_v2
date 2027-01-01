import type { FieldError } from 'utils/apiError';
import { formField } from './publishProblems';
import { isSameValue } from './savedFields';
import type { FieldProblems } from './savedFields';

// What the API refused about a form that's sent as a whole.

/** What it refused, and what it was sent. */
export type Refusal = { errors: FieldError[]; sent: object };

export const NOTHING_REFUSED: Refusal = { errors: [], sent: {} };

/** A problem goes away once the value it's about changes. */
export const stillRefused = ({ errors, sent }: Refusal, now: object): FieldError[] =>
    errors.filter(({ field }) => isSameValue(field, valueIn(now, field), valueIn(sent, field)));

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
