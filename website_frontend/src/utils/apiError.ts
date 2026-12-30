import type { ApiSchema } from 'types/api';
import { apiErrorStatus } from './apiErrorStatus';

const STATUS_FALLBACKS: Record<number, string> = {
    400: 'This pass is no longer available.',
    404: 'This event or pass could not be found.',
    409: 'This pass is no longer available.',
    422: 'Some of the submitted information was invalid.',
};

export const RATE_LIMIT_MESSAGE = "You're making requests too quickly. Please wait a minute and try again.";

export const isRateLimited = (err: unknown): boolean => apiErrorStatus(err) === 429;

export const isNotFound = (err: unknown): boolean => apiErrorStatus(err) === 404;

export type FieldError = ApiSchema<'FieldErrorOut'>;

const isFieldError = (value: unknown): value is FieldError =>
    typeof value === 'object' &&
    value !== null &&
    'field' in value &&
    typeof value.field === 'string' &&
    'message' in value &&
    typeof value.message === 'string';

const bodyOf422 = (err: unknown): object | null => {
    if (apiErrorStatus(err) !== 422 || typeof err !== 'object' || err === null || !('response' in err)) return null;
    const { response } = err;
    if (typeof response !== 'object' || response === null || !('data' in response)) return null;
    return typeof response.data === 'object' ? response.data : null;
};

/** Every problem in a 422 that names the fields it's about, in the API's order. A field can have several. */
export const getFieldErrors = (err: unknown): FieldError[] => {
    const body = bodyOf422(err);
    return body && 'errors' in body && Array.isArray(body.errors) ? body.errors.filter(isFieldError) : [];
};

type ValidationError = { loc: unknown[]; msg: string };

const isValidationError = (value: unknown): value is ValidationError =>
    typeof value === 'object' &&
    value !== null &&
    'loc' in value &&
    Array.isArray(value.loc) &&
    'msg' in value &&
    typeof value.msg === 'string';

/** The fields of a request's body that their own types refused, before the API did anything with it. */
export const getRefusedFields = (err: unknown): FieldError[] => {
    const body = bodyOf422(err);
    if (!body || !('detail' in body) || !Array.isArray(body.detail)) return [];
    // FastAPI names a field as the second part of its `loc`: ["body", "externalUrl"].
    return body.detail
        .filter(isValidationError)
        .flatMap(({ loc: [, field], msg }) =>
            typeof field === 'string' ? [{ field, message: msg.replace(/^Value error, /, '') }] : [],
        );
};

// For "couldn't load" screens: the rate-limit message on a 429, otherwise the page's own fallback text.
export const getLoadErrorMessage = (err: unknown, fallback: string): string =>
    isRateLimited(err) ? RATE_LIMIT_MESSAGE : fallback;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a caught error can be anything
export function getApiErrorMessage(err: any): string {
    const status = apiErrorStatus(err);
    const detail: unknown = err?.response?.data?.detail;

    // Checked first so slowapi's raw "Rate limit exceeded: ..." body is never shown.
    if (isRateLimited(err)) {
        return RATE_LIMIT_MESSAGE;
    }

    if (typeof detail === 'string' && detail.trim()) {
        return detail;
    }

    if (Array.isArray(detail) && detail[0]?.msg) {
        return detail[0].msg;
    }

    if (status && STATUS_FALLBACKS[status]) {
        return STATUS_FALLBACKS[status];
    }

    if (status && status >= 500) {
        return 'Something went wrong on our end. Please try again in a moment.';
    }

    return 'Something went wrong. Please try again.';
}
