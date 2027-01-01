import { browserTimezone, dayAndTime, shortDay } from './zonedTime';

/** "Sat, Jan 9 · 8:00 PM EST": a tournament is played online, so its start is in the viewer's own timezone. */
export const viewerStart = (startsAt: string): string => {
    const { day, time } = dayAndTime(startsAt, browserTimezone());
    return `${day} · ${time}`;
};

/** "Through Jan 10" for "2027-01-10". */
export const lastDayText = (endDate: string): string => `Through ${shortDay(endDate)}`;
