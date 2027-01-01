// Checks what the API sent before a page shows it, for what the schema can't promise.

export type Guard<T> = (value: unknown) => value is T;

export const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
export const isString = (value: unknown): value is string => typeof value === 'string';
export const isNumber = (value: unknown): value is number => typeof value === 'number';
export const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
export const isStringOrNull = (value: unknown): value is string | null => value === null || isString(value);
export const isNumberOrNull = (value: unknown): value is number | null => value === null || isNumber(value);
export const isArrayOf =
    <T>(isItem: Guard<T>) =>
    (value: unknown): value is T[] =>
        Array.isArray(value) && value.every(isItem);
export const isRecordOf =
    <T>(isItem: Guard<T>) =>
    (value: unknown): value is Record<string, T> =>
        isObject(value) && Object.values(value).every(isItem);

/** The value, once it's known to be what was expected. Throws otherwise. */
export const checked = <T, Value>(isExpected: Guard<T>, what: string, value: Value): Value & T => {
    if (!isExpected(value)) throw new Error(`The backend sent ${what} in an unexpected shape.`);
    return value;
};
