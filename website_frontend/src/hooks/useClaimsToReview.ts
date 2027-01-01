import { useCallback } from 'react';
import { getClaimsToReview } from 'services/claimReview';
import type { ClaimList, ClaimsOnListing } from 'services/claimReview';
import { useEventPages } from './useEventPages';
import type { EventPages } from './useEventPages';

/** A listing with every claim waiting on it, or with one reviewed claim. */
export type ListingToReview = ClaimsOnListing & { id: string };
export type ClaimsToReview = EventPages<ListingToReview>;

export const useClaimsToReview = (list: ClaimList, listingId: string | null): ClaimsToReview => {
    const loadPage = useCallback(
        async (cursor: string | null) => {
            const { listings, nextCursor } = await getClaimsToReview(list, listingId, cursor);
            // A listing can have several reviewed claims, each on its own.
            const idOf = ({ listing, claims }: ClaimsOnListing) =>
                list === 'waiting' ? listing.eventId : claims.map(({ id }) => id).join();
            return { events: listings.map((each) => ({ ...each, id: idOf(each) })), nextCursor };
        },
        [list, listingId],
    );
    return useEventPages({
        loadPage,
        loadError: "The claims can't be loaded right now.",
        loadMoreError: "More claims can't be loaded right now.",
    });
};
