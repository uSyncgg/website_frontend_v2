import { useCallback, useEffect, useRef, useState } from 'react';
import { getLoadErrorMessage } from 'utils/apiError';

export type EventPages<Event> = {
    events: Event[];
    loading: boolean;
    error: string;
    hasMore: boolean;
    loadMore: () => Promise<void>;
    /** From the first page again. The events stay shown meanwhile, but not if it fails, as they may have changed. */
    reload: () => Promise<void>;
};

type EventPagesOptions<Event> = {
    /** Has to stay the same function until the list is another one: a new one starts from the first page. */
    loadPage: (cursor: string | null) => Promise<{ events: Event[]; nextCursor: string | null }>;
    loadError: string;
    loadMoreError: string;
    skip?: boolean;
};

// Past the first page, an event can move to a later one (by completing) and be sent again.
const withoutRepeats = <Event extends { id: string }>(shown: Event[], next: Event[]) => [
    ...shown,
    ...next.filter((event) => !shown.some(({ id }) => id === event.id)),
];

/** A list of events the API sends a page at a time. */
export const useEventPages = <Event extends { id: string }>({
    loadPage,
    loadError,
    loadMoreError,
    skip = false,
}: EventPagesOptions<Event>): EventPages<Event> => {
    const [events, setEvents] = useState<Event[]>([]);
    const [cursor, setCursor] = useState<string | null>(null);
    const [loading, setLoading] = useState(!skip);
    const [error, setError] = useState('');
    // Answers to an earlier list (or an unmounted page) are dropped.
    const currentList = useRef(0);

    const load = useCallback(
        async (after: string | null) => {
            const list = currentList.current;
            setLoading(true);
            setError('');
            try {
                const page = await loadPage(after);
                if (list !== currentList.current) return;
                setEvents((shown) => (after ? withoutRepeats(shown, page.events) : page.events));
                setCursor(page.nextCursor);
            } catch (failure) {
                if (list !== currentList.current) return;
                if (!after) {
                    setEvents([]);
                    setCursor(null);
                }
                setError(getLoadErrorMessage(failure, after ? loadMoreError : loadError));
            }
            setLoading(false);
        },
        [loadPage, loadError, loadMoreError],
    );

    const reload = useCallback(() => {
        currentList.current += 1;
        return load(null);
    }, [load]);

    useEffect(() => {
        if (!skip) void load(null);
        return () => {
            currentList.current += 1;
        };
    }, [skip, load]);

    return { events, loading, error, hasMore: cursor !== null, loadMore: () => load(cursor), reload };
};
