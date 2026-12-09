import { useCallback, useEffect, useState } from 'react';
import { getAdminAccounts, getAdminAnalytics, getAdminEvents } from 'services/adminAnalytics';
import { getAdminPassEvent, getAdminPassEvents, type PassOrderStatus } from 'services/adminPasses';
import { adminWalletSummary } from 'services/wallet';

// Loads one admin read when the tab opens. The API client attaches a current token to each
// request, so a token refresh doesn't reload the dashboard. Import this file directly rather
// than through hooks/index.js, so it stays in the admin-only download.
function useAdminRead<T>(fetcher: () => Promise<T>) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<unknown>(null);
    // Bumped by reload() to fetch again, e.g. after a money action changed a balance.
    const [version, setVersion] = useState(0);
    const reload = useCallback(() => setVersion((v) => v + 1), []);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        fetcher()
            .then((res) => {
                if (!cancelled) {
                    setData(res);
                    setError(null);
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [fetcher, version]);

    return { data, loading, error, reload };
}

export const useAdminAnalytics = () => useAdminRead(getAdminAnalytics);
export const useAdminEvents = () => useAdminRead(getAdminEvents);
export const useAdminAccounts = () => useAdminRead(getAdminAccounts);
export const useAdminWalletSummary = () => useAdminRead(adminWalletSummary);
export const useAdminPassEvents = () => useAdminRead(getAdminPassEvents);

export const useAdminPassEvent = (eventId: string, status: PassOrderStatus) => {
    const fetcher = useCallback(() => getAdminPassEvent(eventId, status), [eventId, status]);
    return useAdminRead(fetcher);
};
