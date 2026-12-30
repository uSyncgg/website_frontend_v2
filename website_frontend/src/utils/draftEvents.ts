import type { DraftEvent } from 'services/eventDrafts';

// The API enforces both of these, and doesn't send them.
const MAX_DRAFT_EVENTS = 10;
const KEPT_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export const draftEventName = ({ form }: DraftEvent): string => form.name || 'Untitled event';

export const canStartAnother = (drafts: DraftEvent[]): boolean => drafts.length < MAX_DRAFT_EVENTS;

/** How long until a Draft Event is deleted, if it isn't edited again: "12 days left". */
export const timeLeftLabel = ({ updatedAt }: DraftEvent): string => {
    const daysLeft = (Date.parse(updatedAt) + KEPT_DAYS * DAY_MS - Date.now()) / DAY_MS;
    if (daysLeft < 1) return 'Less than a day left';
    // Rounded up, so one just edited has all its days.
    const days = Math.min(Math.ceil(daysLeft), KEPT_DAYS);
    return days === 1 ? '1 day left' : `${days} days left`;
};
