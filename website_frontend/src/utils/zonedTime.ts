// A date and a time as inputs hold them ("2027-03-05", "19:00"), in a timezone such as "America/New_York".

export type LocalStart = { date: string; time: string };

const DAY_MS = 24 * 60 * 60 * 1000;

export const browserTimezone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The local date and time at a moment. */
export const localStartIn = (at: string, timezone: string): LocalStart => {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-US', {
            timeZone: timezone,
            hourCycle: 'h23',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        })
            .formatToParts(new Date(at))
            .map(({ type, value }) => [type, value]),
    );
    return {
        date: `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}`,
        time: `${parts.hour}:${parts.minute}`,
    };
};

const asIfUtc = ({ date, time }: LocalStart): number => Date.parse(`${date}T${time}Z`);

const offsetAt = (at: number, timezone: string): number =>
    asIfUtc(localStartIn(new Date(at).toISOString(), timezone)) - at;

/**
 * The moment of a local date and time. As the API reads them: a time the clocks skip moves on by
 * the hour they skip, and one that comes twice is the first.
 */
export const startAt = (start: LocalStart, timezone: string): string => {
    const wanted = asIfUtc(start);
    const beforeChange = wanted - offsetAt(wanted - DAY_MS, timezone);
    const afterChange = wanted - offsetAt(wanted + DAY_MS, timezone);
    const isThatTime = (at: number) => at + offsetAt(at, timezone) === wanted;
    const at = !isThatTime(beforeChange) && isThatTime(afterChange) ? afterChange : beforeChange;
    return new Date(at).toISOString();
};

/** "Friday, March 5, 2027 at 7:00 PM" for a moment in a timezone. */
export const longDateTime = (at: string, timezone: string): string =>
    new Intl.DateTimeFormat('en-US', { timeZone: timezone, dateStyle: 'full', timeStyle: 'short' }).format(
        new Date(at),
    );

/** { day: "Sat, Jan 9", time: "8:00 PM EST" } for a moment in a timezone. */
export const dayAndTime = (at: string, timezone: string): { day: string; time: string } => ({
    day: new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
    }).format(new Date(at)),
    time: new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short',
    }).format(new Date(at)),
});

// A day has no time or timezone ("2027-03-05"). Read as a UTC midnight, the viewer's own timezone can't move it.
const utcMidnight = (day: string): Date => new Date(`${day}T00:00:00Z`);

/** "Friday, March 5, 2027" for "2027-03-05". */
export const longDay = (day: string): string =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'full' }).format(utcMidnight(day));

/** "Mar 5" for "2027-03-05". */
export const shortDay = (day: string): string =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(utcMidnight(day));

/** "Mar 5 – 7, 2027", or one day alone. */
export const dayRange = (firstDay: string, lastDay: string, month: 'short' | 'long' = 'short'): string =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month, day: 'numeric', year: 'numeric' }).formatRange(
        utcMidnight(firstDay),
        utcMidnight(lastDay),
    );

export const dayAfter = (day: string): string =>
    new Date(utcMidnight(day).getTime() + DAY_MS).toISOString().slice(0, 10);

export const todayIn = (timezone: string): string => localStartIn(new Date().toISOString(), timezone).date;

/** "7:00 PM" for "19:00". */
export const clockTime = (time: string): string =>
    new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', timeStyle: 'short' }).format(
        asIfUtc({ date: '2000-01-01', time }),
    );

/** "Eastern Time" */
export const timezoneName = (timezone: string): string => genericName(timezone) ?? timezone;

/** "Eastern Time (America/New_York)" */
export const timezoneLabel = (timezone: string): string => {
    const name = genericName(timezone);
    return name && name !== timezone ? `${name} (${timezone})` : timezone;
};

const genericName = (timezone: string): string | undefined => {
    try {
        return new Intl.DateTimeFormat('en-US', { timeZone: timezone, timeZoneName: 'longGeneric' })
            .formatToParts()
            .find((part) => part.type === 'timeZoneName')?.value;
    } catch {
        // Browsers from before 2022 throw on longGeneric.
        return undefined;
    }
};
