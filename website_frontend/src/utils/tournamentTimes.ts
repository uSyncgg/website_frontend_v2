import { browserTimezone, dayAndTime } from './zonedTime';

/** "Sat, Jan 9 · 8:00 PM EST": a tournament is played online, so its start is in the viewer's own timezone. */
export const viewerStart = (startsAt: string): string => {
    const { day, time } = dayAndTime(startsAt, browserTimezone());
    return `${day} · ${time}`;
};

// Only a date, in the host's timezone: read as a UTC midnight, the viewer's own can't move it.
const LAST_DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** "Through Jan 10" for "2027-01-10". */
export const lastDayText = (endDate: string): string => `Through ${LAST_DAY.format(new Date(endDate))}`;
