import apiClient from './apiClient';

// Mirrors LanBracketOut in the backend's app/schemas/events.py: a listed LAN's bracket, sent only once uSync
// staff publish it (null before that).
export interface LanBracket {
    public_id: string;
    status: 'published' | 'complete';
}

const isLanBracket = (value: unknown): value is LanBracket =>
    typeof value === 'object' &&
    value !== null &&
    'public_id' in value &&
    typeof value.public_id === 'string' &&
    'status' in value &&
    (value.status === 'published' || value.status === 'complete');

export const getLanBracket = (path: string) =>
    apiClient.get<unknown>(`/events/lans/${encodeURIComponent(path)}/bracket`).then((response) => {
        const bracket = response.data;
        if (bracket !== null && !isLanBracket(bracket)) {
            throw new Error("The backend sent a listed LAN's bracket in an unexpected shape.");
        }
        return bracket;
    });
