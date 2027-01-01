import type { ApiSchema } from 'types/api';
import { dayRange } from 'utils/zonedTime';

type LeagueTimes = Pick<ApiSchema<'LeaguesOut'>, 'seasonality' | 'seasons' | 'season_text' | 'start_date' | 'end_date'>;

/** When a league runs: its seasons, its dates or both, or an older league's own text. */
export const leagueTimes = ({ seasonality, seasons, season_text, start_date, end_date }: LeagueTimes): string[] => {
    if (season_text !== null) return [season_text];
    // With seasons, `seasonality` is their text. Without, it's the dates again.
    const times = seasons.length > 0 ? [seasonality] : [];
    if (start_date !== null) times.push(dayRange(start_date, end_date ?? start_date, 'long'));
    return times;
};
