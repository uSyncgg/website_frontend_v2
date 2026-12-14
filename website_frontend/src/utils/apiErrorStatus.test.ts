import { apiErrorStatus } from './apiErrorStatus';

describe('apiErrorStatus', () => {
    it('reads the HTTP status from a rejected request', () => {
        expect(apiErrorStatus({ response: { status: 404 } })).toBe(404);
    });

    it('has no status when the request never got a response', () => {
        expect(apiErrorStatus({ message: 'Network Error' })).toBeUndefined();
        expect(apiErrorStatus({ response: undefined })).toBeUndefined();
    });

    it('has no status for values that are not request errors', () => {
        expect(apiErrorStatus(undefined)).toBeUndefined();
        expect(apiErrorStatus(null)).toBeUndefined();
        expect(apiErrorStatus('boom')).toBeUndefined();
        expect(apiErrorStatus(new Error('boom'))).toBeUndefined();
    });
});
