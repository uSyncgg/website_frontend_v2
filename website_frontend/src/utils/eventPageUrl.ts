import { findGameByApiName } from 'data/games';
import { lanUrl, tournamentUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import { buildEventPath } from './eventPaths';

type ListedEvent = Pick<ApiSchema<'OwnListingOut'>, 'eventType' | 'game' | 'path'>;

/** A listed event's Event Page. Null for a league whose game has no leagues page. */
export const eventPageUrl = ({ eventType, game, path }: ListedEvent): string | null => {
    switch (eventType) {
        case 'lan':
        case 'convention':
            return lanUrl(path);
        case 'tournament':
            return tournamentUrl(path);
        case 'league': {
            const leagues = findGameByApiName(game ?? undefined)?.sections.leagues;
            return leagues ? buildEventPath(leagues.path, path) : null;
        }
    }
};
