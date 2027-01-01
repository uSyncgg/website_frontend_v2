import { useCallback } from 'react';
import { getOwnListedEvents } from 'services/events';
import type { ListedGroup } from 'services/events';
import type { ApiSchema } from 'types/api';
import { useEventPages } from './useEventPages';
import type { EventPages } from './useEventPages';

export type OwnListedEvent = ApiSchema<'OwnListingOut'>;
export type OwnListedEvents = EventPages<OwnListedEvent>;

type OwnListedEventsOptions = { only: ListedGroup; skip?: boolean };

export const useOwnListedEvents = ({ only, skip }: OwnListedEventsOptions): OwnListedEvents => {
    const loadPage = useCallback((cursor: string | null) => getOwnListedEvents(only, cursor), [only]);
    return useEventPages({
        loadPage,
        loadError: "We couldn't load your listed events.",
        loadMoreError: "We couldn't load more of your listed events.",
        skip,
    });
};
