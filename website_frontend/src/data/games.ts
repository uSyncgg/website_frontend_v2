import { GAME_ICONS } from 'catalog/gameIcons';

interface GameSection {
    path: string;
}

interface LansSection extends GameSection {
    mapColor: string;
    /** Position in the LAN map's legend, which isn't in the order of GAMES. */
    mapOrder: number;
}

/** A game has a Game Section only if it has an entry here. */
interface GameSections {
    leagues?: GameSection;
    lans?: LansSection;
    tournaments?: GameSection;
    wagers?: GameSection;
    headToHead?: GameSection;
}

export type GameSectionKey = keyof GameSections;

export interface Game {
    /** Used for search aliases and stats URLs. */
    slug: string;
    name: string;
    /** The name Listed Event endpoints use, e.g. 'CS2' for Counter-Strike 2. */
    apiName: string;
    /** The key Hosted Event endpoints use. */
    bracketKey: string;
    path: string;
    genre: string;
    image: string;
    sections: GameSections;
}

/** Every game uSync supports, in the order the site lists them. */
export const GAMES: readonly Game[] = [
    {
        slug: 'call-of-duty',
        name: 'Call of Duty',
        apiName: 'Call of Duty',
        bracketKey: 'call_of_duty',
        path: '/games/call-of-duty',
        genre: 'FPS',
        image: GAME_ICONS['call-of-duty'],
        sections: {
            leagues: { path: '/games/call-of-duty/leagues' },
            lans: { path: '/games/call-of-duty/lans', mapColor: '#3a7bd5', mapOrder: 1 },
            // Tournaments live outside the /games tree.
            tournaments: { path: '/tournaments/call-of-duty-tournaments' },
            wagers: { path: '/games/call-of-duty/wagers' },
            headToHead: { path: '/games/call-of-duty/head-to-head' },
        },
    },
    {
        slug: 'warzone',
        name: 'Warzone',
        apiName: 'Warzone',
        bracketKey: 'warzone',
        path: '/games/warzone',
        genre: 'Battle Royale',
        image: GAME_ICONS.warzone,
        sections: {
            leagues: { path: '/games/warzone/leagues' },
            lans: { path: '/games/warzone/lans', mapColor: '#2ea855', mapOrder: 4 },
            wagers: { path: '/games/warzone/wagers' },
            headToHead: { path: '/games/warzone/head-to-head' },
        },
    },
    {
        slug: 'halo',
        name: 'Halo',
        apiName: 'Halo',
        bracketKey: 'halo',
        path: '/games/halo',
        genre: 'FPS',
        image: GAME_ICONS.halo,
        sections: {
            leagues: { path: '/games/halo/leagues' },
            lans: { path: '/games/halo/lans', mapColor: '#eee242', mapOrder: 3 },
            wagers: { path: '/games/halo/wagers' },
            headToHead: { path: '/games/halo/head-to-head' },
        },
    },
    {
        slug: 'league-of-legends',
        name: 'League of Legends',
        apiName: 'League of Legends',
        bracketKey: 'league_of_legends',
        path: '/games/LoL',
        genre: 'MOBA',
        image: GAME_ICONS['league-of-legends'],
        sections: {
            leagues: { path: '/games/LoL/leagues' },
            lans: { path: '/games/LoL/lans', mapColor: '#962d2d', mapOrder: 2 },
            wagers: { path: '/games/LoL/wagers' },
            headToHead: { path: '/games/LoL/head-to-head' },
        },
    },
    {
        slug: 'rocket-league',
        name: 'Rocket League',
        apiName: 'Rocket League',
        bracketKey: 'rocket_league',
        path: '/games/RocketLeague',
        genre: 'Sports',
        image: GAME_ICONS['rocket-league'],
        sections: {
            leagues: { path: '/games/RocketLeague/leagues' },
            wagers: { path: '/games/RocketLeague/wagers' },
            headToHead: { path: '/games/RocketLeague/head-to-head' },
        },
    },
    {
        slug: 'valorant',
        name: 'Valorant',
        apiName: 'Valorant',
        bracketKey: 'valorant',
        path: '/games/Valorant',
        genre: 'FPS',
        image: GAME_ICONS.valorant,
        sections: {
            leagues: { path: '/games/Valorant/leagues' },
            wagers: { path: '/games/Valorant/wagers' },
            headToHead: { path: '/games/Valorant/head-to-head' },
        },
    },
    {
        slug: 'cs2',
        name: 'Counter-Strike 2',
        apiName: 'CS2',
        bracketKey: 'cs2',
        path: '/games/CS2',
        genre: 'FPS',
        image: GAME_ICONS.cs2,
        sections: {
            leagues: { path: '/games/CS2/leagues' },
            wagers: { path: '/games/CS2/wagers' },
            headToHead: { path: '/games/CS2/head-to-head' },
        },
    },
];

export const findGameByApiName = (apiName: string | undefined) => GAMES.find((game) => game.apiName === apiName);

/**
 * The games that have one Game Section, each pointing straight at it: `path` is the section's page rather than the
 * game's hub, and it's the only section listed.
 */
export const gamesInSection = (key: GameSectionKey): Game[] =>
    GAMES.flatMap((game) => {
        const section = game.sections[key];
        return section ? [{ ...game, path: section.path, sections: { [key]: section } }] : [];
    });
