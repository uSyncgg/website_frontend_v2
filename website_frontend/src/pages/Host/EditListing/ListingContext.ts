import { createContext, useContext } from 'react';
import type { ListingToEdit } from 'services/events';
import type { ListingForm } from './listingForm';

/** For what only the edit page's own fields need. The event form's fields use useEventFields. */
export type OpenListing = {
    /** The event as it was before these edits. */
    listing: ListingToEdit;
    form: ListingForm;
    edit: (changes: Partial<ListingForm>) => void;
};

export const ListingContext = createContext<OpenListing | null>(null);

export const useListing = (): OpenListing => {
    const openListing = useContext(ListingContext);
    if (!openListing) throw new Error('useListing must be used on the page that edits a listed event');
    return openListing;
};
