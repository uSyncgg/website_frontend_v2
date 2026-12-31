import { useCallback, useEffect, useRef, useState } from 'react';
import { getOwnListedEvents } from 'services/events';
import type { ListedGroup } from 'services/events';
import { getLoadErrorMessage } from 'utils/apiError';
import type { ApiSchema } from 'types/api';

export type OwnListedEvent = ApiSchema<'OwnListingOut'>;

export type OwnListedEvents = {
    events: OwnListedEvent[];
    loading: boolean;
    error: string;
    hasMore: boolean;
    loadMore: () => Promise<void>;
    /** From the first page again. The events stay shown meanwhile, but not if it fails, as they may have changed. */
    reload: () => Promise<void>;
};

// Past the first page, an event can move to a later one (by completing) and be sent again.
const withoutRepeats = (shown: OwnListedEvent[], next: OwnListedEvent[]) => [
    ...shown,
    ...next.filter((event) => !shown.some(({ id }) => id === event.id)),
];

type OwnListedEventsOptions = { only: ListedGroup; skip?: boolean };

export const useOwnListedEvents = ({ only, skip = false }: OwnListedEventsOptions): OwnListedEvents => {
    const [events, setEvents] = useState<OwnListedEvent[]>([]);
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
                const page = await getOwnListedEvents(only, after);
                if (list !== currentList.current) return;
                setEvents((shown) => (after ? withoutRepeats(shown, page.events) : page.events));
                setCursor(page.nextCursor);
            } catch (err) {
                if (list !== currentList.current) return;
                if (!after) {
                    setEvents([]);
                    setCursor(null);
                }
                setError(
                    getLoadErrorMessage(
                        err,
                        after ? "We couldn't load more of your listed events." : "We couldn't load your listed events.",
                    ),
                );
            }
            setLoading(false);
        },
        [only],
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
