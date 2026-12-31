import type { ApiSchema } from 'types/api';

type LeagueTimes = Pick<ApiSchema<'LeaguesOut'>, 'seasonality' | 'seasons' | 'season_text' | 'start_date' | 'end_date'>;

// The dates have no time or timezone: read as UTC midnights, the viewer's own can't move them.
const DAYS = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** When a league runs: its seasons, its dates or both, or an older league's own text. */
export const leagueTimes = ({ seasonality, seasons, season_text, start_date, end_date }: LeagueTimes): string[] => {
    if (season_text !== null) return [season_text];
    // With seasons, `seasonality` is their text. Without, it's the dates again.
    const times = seasons.length > 0 ? [seasonality] : [];
    if (start_date !== null) times.push(DAYS.formatRange(new Date(start_date), new Date(end_date ?? start_date)));
    return times;
};
