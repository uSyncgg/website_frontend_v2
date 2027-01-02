import type { ApiSchema } from 'types/api';
import { formatDate } from './formatDate';
import { EVENT_TYPES } from './hostEvents';
import { dayRange, localStartIn } from './zonedTime';

// A listed event's type and dates, as every list of events words them. A profile's hosted events are worded so too.

type EventWithDates = Pick<ApiSchema<'OwnListingOut'>, 'eventType' | 'startsAt' | 'endDate' | 'timezone'>;

export const LISTED_TYPE_LABELS: Record<EventWithDates['eventType'], string> = {
    ...EVENT_TYPES,
    convention: 'Convention',
};

type ProfileEvent = ApiSchema<'ProfileEventOut'>;

/** Everything a host can own, League Parents and platforms too, as profiles and Event Claims name it. */
export const LISTING_TYPE_LABELS: Record<ProfileEvent['eventType'], string> = {
    ...LISTED_TYPE_LABELS,
    league_parent: 'League Parent',
    wager: 'Wager platform',
    'head-to-head': 'Head-to-head platform',
};

/** Not a League Parent or platform: those have no dates at all, so "No dates set" would be wrong for them. */
export const isEvent = (listed: ProfileEvent): listed is ProfileEvent & EventWithDates =>
    listed.eventType in LISTED_TYPE_LABELS;

// A tournament is played online, so its start is in the viewer's own time. The others are days where the event is.
export const dateText = ({ eventType, startsAt, endDate, timezone }: EventWithDates): string => {
    if (startsAt === null || timezone === null) return 'No dates set';
    if (eventType === 'tournament') return formatDate(startsAt);
    const firstDay = localStartIn(startsAt, timezone).date;
    return dayRange(firstDay, endDate ?? firstDay);
};
