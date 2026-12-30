import { useCallback, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router';
import { useCurrentUser } from 'hooks/UseAuth/CurrentUserContext';
import { getApiErrorMessage } from 'utils/apiError';
import { canHostBrackets } from 'utils/profiles';
import type { CurrentUser } from './UseAuth/CurrentUserContext';

// "Post Your Event" (navbar, footer and the old /more/eventhost links) opens the event form for
// a host. Anyone who can't post yet gets a notice at the top of the page saying what to do
// instead. The notice is shared state so the navbar can show it whichever link was used.

type BlockedReason = 'signed_out' | 'incomplete' | 'load_failed' | 'no_host' | 'hosting_off';
type HostNotice = { reason: BlockedReason } | { reason: 'switch_failed'; error: string };

// Waits for the account to load, then does the same as the navbar link.
const POST_YOUR_EVENT_PATH = '/more/eventhost';

let notice: HostNotice | null = null;
const listeners = new Set<() => void>();
const setNotice = (next: HostNotice | null) => {
    notice = next;
    listeners.forEach((fn) => fn());
};
const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

export const useHostNotice = () =>
    useSyncExternalStore(
        subscribe,
        () => notice,
        () => null,
    );
export const dismissHostNotice = () => setNotice(null);
export const showHostingOffNotice = () => setNotice({ reason: 'hosting_off' });

const blockedReason = (
    status: Exclude<CurrentUser['status'], 'loading'>,
    host: CurrentUser['profiles'][number] | undefined,
): BlockedReason | null => {
    if (status === 'anonymous') return 'signed_out';
    if (status === 'incomplete') return 'incomplete';
    if (status === 'error') return 'load_failed';
    if (!host) return 'no_host';
    return canHostBrackets(host) ? null : 'hosting_off';
};

/**
 * Returns postEvent(): goes to the event form as the account's host profile (switching the
 * "Viewing as" view to it first if needed), or shows the notice and returns false. While the
 * account is still loading it goes to the page that waits for it.
 */
export const usePostYourEvent = () => {
    const { status, profiles, defaultProfile, switchProfile } = useCurrentUser();
    const navigate = useNavigate();

    return useCallback(
        async ({ replace = false }: { replace?: boolean } = {}) => {
            if (status === 'loading') {
                setNotice(null);
                void navigate(POST_YOUR_EVENT_PATH, { replace });
                return true;
            }

            const host = profiles.find((p) => p.type === 'host');
            const reason = blockedReason(status, host);
            if (reason) {
                setNotice({ reason });
                return false;
            }

            setNotice(null);
            if (defaultProfile?.public_id !== host?.public_id) {
                try {
                    await switchProfile('host');
                } catch (error) {
                    setNotice({ reason: 'switch_failed', error: getApiErrorMessage(error) });
                    return false;
                }
            }
            void navigate('/host/events/new', { replace });
            return true;
        },
        [status, profiles, defaultProfile, switchProfile, navigate],
    );
};
