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

// A tournament is played online, so its start is in the viewer's own time. The others are days where the event is.
export const dateText = ({ eventType, startsAt, endDate, timezone }: EventWithDates): string => {
    if (startsAt === null || timezone === null) return 'No dates set';
    if (eventType === 'tournament') return formatDate(startsAt);
    const firstDay = localStartIn(startsAt, timezone).date;
    return dayRange(firstDay, endDate ?? firstDay);
};
