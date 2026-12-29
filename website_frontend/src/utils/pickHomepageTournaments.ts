import type { ApiSchema } from 'types/api';
import { parseEstDate } from 'utils/tournamentDate';

export type CodTournament = ApiSchema<'CodTournamentOut'>;

// Picks up to 4 tournaments for the homepage highlight section: simply the
// soonest upcoming tournaments, ordered by start date + time.
export function pickHomepageTournaments(tournaments: CodTournament[] | null | undefined): CodTournament[] {
    const now = new Date();

    return (
        (tournaments || [])
            .map((tournament) => ({ tournament, startDate: parseEstDate(tournament.date, tournament.time) }))
            .filter(({ startDate }) => startDate && startDate > now)
            // @ts-expect-error -- the filter above drops null dates, and subtracting two Dates compares their timestamps
            .sort((a, b) => a.startDate - b.startDate)
            .slice(0, 4)
            .map(({ tournament }) => tournament)
    );
}
