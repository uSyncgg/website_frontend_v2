import { useCallback, useEffect, useRef, useState } from 'react';
import { getOwnListedEvents } from 'services/events';
import { getLoadErrorMessage } from 'utils/apiError';
import type { ApiSchema } from 'types/api';

export type OwnListedEvent = ApiSchema<'OwnListingOut'>;

export type OwnListedEvents = {
    events: OwnListedEvent[];
    loading: boolean;
    error: string;
    hasMore: boolean;
    // Loads the next page, or the first one again if that failed.
    loadMore: () => Promise<void>;
};

// Past the first page, an event can move to a later one (by completing) and be sent again.
const withoutRepeats = (shown: OwnListedEvent[], next: OwnListedEvent[]) => [
    ...shown,
    ...next.filter((event) => !shown.some(({ id }) => id === event.id)),
];

// The listed events the signed-in account owns. A page that fails to load leaves the earlier ones shown.
export const useOwnListedEvents = ({ skip }: { skip: boolean }): OwnListedEvents => {
    const [events, setEvents] = useState<OwnListedEvent[]>([]);
    const [cursor, setCursor] = useState<string | null>(null);
    const [loading, setLoading] = useState(!skip);
    const [error, setError] = useState('');
    // Answers to an earlier list (or an unmounted page) are dropped.
    const currentList = useRef(0);

    const load = useCallback(async (after: string | null) => {
        const list = currentList.current;
        setLoading(true);
        setError('');
        try {
            const page = await getOwnListedEvents(after);
            if (list !== currentList.current) return;
            setEvents((shown) => (after ? withoutRepeats(shown, page.events) : page.events));
            setCursor(page.nextCursor);
        } catch (err) {
            if (list !== currentList.current) return;
            setError(
                getLoadErrorMessage(
                    err,
                    after ? "We couldn't load more of your listed events." : "We couldn't load your listed events.",
                ),
            );
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        if (!skip) void load(null);
        return () => {
            currentList.current += 1;
        };
    }, [skip, load]);

    return { events, loading, error, hasMore: cursor !== null, loadMore: () => load(cursor) };
};
