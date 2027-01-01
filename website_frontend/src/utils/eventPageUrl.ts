import { findGameByApiName } from 'data/games';
import type { GameSectionKey } from 'data/games';
import { lanUrl, tournamentUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import { buildEventPath } from './eventPaths';

type Listed = Pick<ApiSchema<'ProfileEventOut'>, 'eventType' | 'game' | 'path'>;

const inSection = (section: GameSectionKey, { game, path }: Listed): string | null => {
    const page = findGameByApiName(game ?? undefined)?.sections[section];
    return page ? buildEventPath(page.path, path) : null;
};

/** The page of anything listed: an event, League Parent or platform. Null if its game has no section for it. */
export const eventPageUrl = (listed: Listed): string | null => {
    const { eventType, path } = listed;
    switch (eventType) {
        case 'lan':
        case 'convention':
            return lanUrl(path);
        case 'tournament':
            return tournamentUrl(path);
        case 'league':
        case 'league_parent':
            return inSection('leagues', listed);
        case 'wager':
            return inSection('wagers', listed);
        case 'head-to-head':
            return inSection('headToHead', listed);
    }
};
