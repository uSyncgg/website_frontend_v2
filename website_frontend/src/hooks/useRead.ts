import { useCallback, useEffect, useState } from 'react';

/** Loads something when the page opens, and again when `fetcher` changes, so keep that the same between renders. */
export function useRead<T>(fetcher: () => Promise<T>) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<unknown>(null);
    // Bumped by reload() to fetch again, e.g. after a change was refused because it was out of date.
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
