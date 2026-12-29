import { getProfile, getProfileSettings } from 'services/user';
import type { ProfileType } from 'utils/profiles';
import { useAsync } from './useEvents';

export function useProfile(publicId: string) {
    return useAsync(() => getProfile(publicId), [publicId]);
}

// One of the signed in user's profiles, by type. Waits (stays loading) until there's a token.
export function useSettings(token: string | null | undefined, type: ProfileType) {
    return useAsync(() => getProfileSettings(type, token), [token, type], { skip: !token || !type });
}
