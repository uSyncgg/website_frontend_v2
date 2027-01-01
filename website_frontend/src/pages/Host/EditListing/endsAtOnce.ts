import type { ListingChanges, ListingToEdit } from 'services/events';
import { localStartIn } from 'utils/zonedTime';
import { startTimezone } from '../EventForm/eventForm';
import type { ListingForm } from './listingForm';

export const ENDS_NOW =
    "This ends your event now. It will show as completed, and you won't be able to edit it any more.";

/**
 * What to warn about when a new last day, or none, makes an event that has started Completed as soon as it's
 * saved. Its owner can't edit it after that. Not for leagues, whose seasons decide it too.
 */
export const endsAtOnceWarnings = (listing: ListingToEdit, form: ListingForm, changes: ListingChanges): string[] => {
    const startsAt = changes.startsAt ?? listing.startsAt;
    if (!('endDate' in changes) || !startsAt || Date.parse(startsAt) > Date.now()) return [];
    const today = localStartIn(new Date().toISOString(), startTimezone(form)).date;
    if (changes.endDate && changes.endDate >= today) return [];
    return [ENDS_NOW];
};
