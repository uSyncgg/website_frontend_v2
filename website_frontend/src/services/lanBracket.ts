import apiClient from './apiClient';
import type { ApiResponse, ApiSchema } from 'types/api';

// A listed LAN's bracket, sent only once uSync staff publish it (null before that).
export type LanBracket = ApiSchema<'LanBracketOut'>;

const isLanBracket = (value: unknown): value is LanBracket =>
    typeof value === 'object' &&
    value !== null &&
    'public_id' in value &&
    typeof value.public_id === 'string' &&
    'status' in value &&
    (value.status === 'published' || value.status === 'complete');

export const getLanBracket = (path: string) =>
    apiClient
        .get<ApiResponse<'/events/lans/{path}/bracket', 'get'>>(`/events/lans/${encodeURIComponent(path)}/bracket`)
        .then((response) => {
            const bracket = response.data;
            if (bracket !== null && !isLanBracket(bracket)) {
                throw new Error("The backend sent a listed LAN's bracket in an unexpected shape.");
            }
            return bracket;
        });
