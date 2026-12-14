import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from 'services/supabaseClient';
import { deleteProfile, getMe, setDefaultProfile } from 'services/user';
import type { ApiResponse } from 'types/api';
import { byProfileType } from 'utils/profiles';
import { useAuth } from './useAuth';

// status is one of:
// - 'loading'    auth session or profile lookup still in flight
// - 'anonymous'  not logged in
// - 'incomplete' logged in through Supabase, but sign-up isn't finished (/users/me 404s)
// - 'complete'   logged in with at least one profile
// - 'error'      logged in, but the lookup failed for another reason
//
// me is GET /users/me: { verified, default_profile, profiles }. Each profile is a summary
// ({ type, username, public_id, profile_picture }). defaultProfile is the one the navbar shows.
export type CurrentUserStatus = 'loading' | 'anonymous' | 'incomplete' | 'complete' | 'error';

type Me = ApiResponse<'/users/me', 'get'>;
type ProfileSummary = Me['profiles'][number];
type ProfileType = ProfileSummary['type'];

export type CurrentUser = {
    status: CurrentUserStatus;
    me: Me | null;
    defaultProfile: ProfileSummary | null;
    profiles: ProfileSummary[];
    refresh: () => Promise<void>;
    switchProfile: (type: ProfileType) => Promise<void>;
    removeProfile: (type: ProfileType) => Promise<void>;
    logout: () => Promise<void>;
};

const CurrentUserContext = createContext<CurrentUser | null>(null);

export function CurrentUserProvider({ children }: { children: ReactNode }) {
    const { session, loading: authLoading } = useAuth();
    const [status, setStatus] = useState<CurrentUserStatus>('loading');
    const [me, setMe] = useState<Me | null>(null);

    const userId = session?.user?.id;
    const token = session?.access_token;

    const refresh = useCallback(async () => {
        if (!token) return;
        try {
            setMe(await getMe(token));
            setStatus('complete');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any -- axios rejects with any; the status read narrows it
        } catch (err: any) {
            setMe(null);
            // Only a 404 means "no profile yet" - anything else (network, 5xx) must not
            // tell an existing user to complete their profile.
            setStatus(err.response?.status === 404 ? 'incomplete' : 'error');
        }
    }, [token]);

    // Re-run the lookup only when the signed in user changes, not on every token refresh.
    useEffect(() => {
        if (authLoading) return;
        if (!userId) {
            setMe(null);
            setStatus('anonymous');
            return;
        }
        setStatus('loading');
        void refresh();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authLoading, userId]);

    // Switches which profile the navbar shows. The response is the new /me, so no refetch.
    // Throws on failure so the caller can show the error.
    const switchProfile = useCallback(
        async (type: ProfileType) => {
            setMe(await setDefaultProfile(type, token));
        },
        [token],
    );

    // Deletes one profile. The response is the new /me (with the oldest remaining profile as
    // the default if the deleted one was). Throws on failure so the caller can show the error.
    const removeProfile = useCallback(
        async (type: ProfileType) => {
            setMe(await deleteProfile(type, token));
        },
        [token],
    );

    const logout = useCallback(async () => {
        await supabase.auth.signOut();
        // Hard reload so nothing on the page holds on to the old user's state.
        window.location.assign('/');
    }, []);

    const value: CurrentUser = {
        status,
        me,
        defaultProfile: me?.default_profile ?? null,
        profiles: [...(me?.profiles ?? [])].sort(byProfileType),
        refresh,
        switchProfile,
        removeProfile,
        logout,
    };

    return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}

// Every reader destructures the result, so outside a CurrentUserProvider they'd crash anyway; this names the cause.
export function useCurrentUser(): CurrentUser {
    const currentUser = useContext(CurrentUserContext);
    if (!currentUser) throw new Error('useCurrentUser must be used inside a CurrentUserProvider');
    return currentUser;
}
