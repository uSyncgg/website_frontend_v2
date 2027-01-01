import type { DraftFields, SavedDraftFields } from 'services/eventDrafts';
import type { ListingChanges } from 'services/events';

// The fields a Draft Event or a listed event is saved with, by the API's names, and comparing and copying them.

export type SavedField = keyof DraftFields;
/** Any field the form's inputs can be for: a listed event has some that a Draft Event doesn't. */
export type FieldName = SavedField | keyof ListingChanges;

/** Why something in the form can't be saved. Only a value the API would refuse is refused. */
export type UnsavedField = { reason: string; isRefused: boolean };
export type UnsavedFields = Partial<Record<SavedField, UnsavedField>>;
/** By any name the API gives a field, as its problems can be with one the form doesn't know. */
export type FieldProblems = Partial<Record<string, Pick<UnsavedField, 'reason'> & Partial<UnsavedField>>>;

/** Fields in neither are kept as they're saved. */
export type EventFormReading = { values: DraftFields; unsaved: UnsavedFields };

/** The values that differ from what's saved, with a null for each one that was emptied. */
export const changedFields = (values: DraftFields, saved: SavedDraftFields): DraftFields => {
    const changed = pickFields(values, (field) => !isSameValue(field, values[field], saved[field]));
    // Alone, the timezone would make the saved start another time of day.
    if ('timezone' in changed && !('startsAt' in values) && saved.startsAt) delete changed.timezone;
    // Together, or the local time couldn't be worked out again on another device.
    return 'startsAt' in changed && 'timezone' in values ? { ...changed, timezone: values.timezone } : changed;
};

export const keysIn = <Fields extends object>(fields: Fields): Extract<keyof Fields, string>[] =>
    Object.keys(fields).filter((key): key is Extract<keyof Fields, string> => key in fields);

/** Copies one field, so both sides keep its own type. */
export const copyField = <Fields, Field extends keyof Fields>(from: Fields, to: Fields, field: Field): void => {
    to[field] = from[field];
};

export const pickFields = <Fields extends Partial<Record<FieldName, unknown>>>(
    fields: Fields,
    isPicked: (field: keyof Fields) => boolean,
): Partial<Fields> => {
    const picked: Partial<Fields> = {};
    keysIn(fields)
        .filter(isPicked)
        .forEach((field) => copyField(fields, picked, field));
    return picked;
};

export const isSameValue = (field: string, one: unknown, other: unknown): boolean =>
    // The API writes the same moment differently than toISOString does.
    field === 'startsAt' && typeof one === 'string' && typeof other === 'string'
        ? Date.parse(one) === Date.parse(other)
        : JSON.stringify(one ?? null) === JSON.stringify(other ?? null);
