import { useCallback } from 'react';
import { getProfileEvents } from 'services/events';
import type { ApiSchema } from 'types/api';
import { useEventPages } from './useEventPages';
import type { EventPages } from './useEventPages';

export type ProfileEvent = ApiSchema<'ProfileEventOut'>;

/** The events, League Parents and platforms a profile runs, as anyone sees them. */
export const useProfileEvents = (publicId: string, { skip }: { skip?: boolean } = {}): EventPages<ProfileEvent> => {
    const loadPage = useCallback((cursor: string | null) => getProfileEvents(publicId, cursor), [publicId]);
    return useEventPages({
        loadPage,
        loadError: "Events can't be loaded right now.",
        loadMoreError: "More events can't be loaded right now.",
        skip,
    });
};
