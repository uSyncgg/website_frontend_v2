import { GAME_ICONS } from 'catalog/gameIcons';

interface GameSection {
    path: string;
}

/** `title` and `description` are for search engines. A page's visible heading can differ. */
interface SeoCopy {
    title: string;
    description: string;
}

interface GameHub extends SeoCopy {
    heading: string;
    eyebrow: string;
    /** The class that sets the header's background image. */
    headerClass: string;
}

export interface LeaguesSection extends GameSection, SeoCopy {
    heading: string;
    headerClass: string;
}

export interface LansSection extends GameSection, SeoCopy {
    mapColor: string;
    /** Position in the LAN map's legend, which isn't in the order of GAMES. */
    mapOrder: number;
}

/** A Game Section listing Listed Platforms: wagers or head-to-head. */
export interface PlatformsSection extends GameSection, SeoCopy {
    headerClass: string;
}

/** A game has a Game Section only if it has an entry here. */
interface GameSections {
    leagues?: LeaguesSection;
    lans?: LansSection;
    tournaments?: GameSection;
    wagers?: PlatformsSection;
    headToHead?: PlatformsSection;
}

export type GameSectionKey = keyof GameSections;

/** What visitors see each Game Section called, for every game. */
export const SECTION_LABELS: Record<GameSectionKey, string> = {
    leagues: 'Leagues',
    lans: 'LANs',
    tournaments: 'Tournaments',
    wagers: 'Wagers',
    headToHead: 'Head-to-Head',
};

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
    hub: GameHub;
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
        hub: {
            title: 'Call of Duty',
            heading: 'Call of Duty',
            eyebrow: 'Console · Crossplay',
            description:
                'Call of Duty leagues, LANs, wagers, head-to-head, and tournaments. Find every type of competition from every site.',
            headerClass: 'codGamePage',
        },
        sections: {
            leagues: {
                path: '/games/call-of-duty/leagues',
                title: 'Call of Duty Leagues',
                heading: 'Call of Duty Leagues',
                description:
                    'Call of Duty leagues for amateur players looking for high level competition. Every Call of Duty league in one place.',
                headerClass: 'lansPage',
            },
            lans: {
                path: '/games/call-of-duty/lans',
                title: 'Call of Duty LANs',
                description:
                    'Call of Duty LAN tournaments near you. Find the closest Call of Duty LANs to where you live and work. Every LAN going on near you.',
                mapColor: '#3a7bd5',
                mapOrder: 1,
            },
            // Tournaments live outside the /games tree.
            tournaments: { path: '/tournaments/call-of-duty-tournaments' },
            wagers: {
                path: '/games/call-of-duty/wagers',
                title: 'Call of Duty Wagers',
                description:
                    'Wagers for Call of Duty from every website out there. Find the best website to play Call of Duty wagers.',
                headerClass: 'codWagersPage',
            },
            headToHead: {
                path: '/games/call-of-duty/head-to-head',
                title: 'Call of Duty Head-to-Head',
                description:
                    'Call of Duty XP and ladder matches. Free competitive cod esports matches to improve your skill.',
                headerClass: 'codh2hPage',
            },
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
        hub: {
            title: 'Warzone',
            heading: 'Call of Duty: Warzone',
            eyebrow: 'Console · Crossplay',
            description:
                'Find Warzone esports events. Browse head-to-head matches, LAN events, leagues, and wager platforms for Call of Duty Warzone players of all skill levels.',
            headerClass: 'wzGamePage',
        },
        sections: {
            leagues: {
                path: '/games/warzone/leagues',
                title: 'Warzone Leagues',
                heading: 'Warzone Leagues',
                description:
                    'Find Warzone leagues. Browse competitive Call of Duty Warzone league opportunities for players looking to compete in organized team play.',
                headerClass: 'wzLeaguePage',
            },
            lans: {
                path: '/games/warzone/lans',
                title: 'Warzone LANs',
                description:
                    'Find Warzone LAN events near you. Browse in-person Call of Duty Warzone LAN tournaments and events happening across North America and beyond.',
                mapColor: '#2ea855',
                mapOrder: 4,
            },
            wagers: {
                path: '/games/warzone/wagers',
                title: 'Warzone Wagers',
                description:
                    'Find the best Warzone wager platforms. Compare Checkmate Gaming, 1v1 Me, Gamer Saloon, and Ewagers to wager on your Call of Duty Warzone skills.',
                headerClass: 'lolWagerPage',
            },
            headToHead: {
                path: '/games/warzone/head-to-head',
                title: 'Warzone Head-to-Head',
                description:
                    'Find Warzone head-to-head match platforms. Compare Checkmate Gaming for competitive Warzone matches and ladders with prizes based on your record.',
                headerClass: 'lolLeaguePage',
            },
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
        hub: {
            title: 'Halo',
            heading: 'Halo Infinite',
            eyebrow: 'Console · Crossplay',
            description:
                'Halo and Halo Infinite LANs, leagues, wagers, tournaments, and head-to-head matches from across the globe. Find your next event today.',
            headerClass: 'haloGamePage',
        },
        sections: {
            leagues: {
                path: '/games/halo/leagues',
                title: 'Halo Leagues',
                heading: 'Halo Leagues',
                description:
                    'Halo esports leagues. Find all of the Halo leagues happening in one place. Find your event today.',
                headerClass: 'haloLeaguePage',
            },
            lans: {
                path: '/games/halo/lans',
                title: 'Halo LANs',
                description:
                    'Halo LAN tournaments near you and across the world. Find the closest Halo LAN to you today.',
                mapColor: '#eee242',
                mapOrder: 3,
            },
            wagers: {
                path: '/games/halo/wagers',
                title: 'Halo Wagers',
                description: 'Halo wager matches. Join today and play Halo for money and make a living while gaming.',
                headerClass: 'haloWagerPage',
            },
            headToHead: {
                path: '/games/halo/head-to-head',
                title: 'Halo Head-to-Head',
                description:
                    'Halo XP Matches. Find free to play head-to-head matches to become better overall at competitive Halo.',
                headerClass: 'codh2hPage',
            },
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
        hub: {
            title: 'League of Legends',
            heading: 'League of Legends',
            eyebrow: 'PC',
            description:
                'League of Legends LANs, leagues, tournaments, head-to-head, and wagers from every site on Google. Earn money playing League of Legends.',
            headerClass: 'lolGamePage',
        },
        sections: {
            leagues: {
                path: '/games/LoL/leagues',
                title: 'League of Legends Leagues',
                heading: 'League of Legends Leagues',
                description:
                    'League of Legends leagues. Compete for cash prizes. Sign up based on your in-game rank and elevate your league status forever.',
                headerClass: 'lolLeaguePage',
            },
            lans: {
                path: '/games/LoL/lans',
                title: 'League of Legends LANs',
                description:
                    'League of Legends LANs near you. Find a LAN that is closest to you on our world renown LAN map.',
                mapColor: '#962d2d',
                mapOrder: 2,
            },
            wagers: {
                path: '/games/LoL/wagers',
                title: 'League of Legends Wagers',
                description:
                    'Wagers for League of Legends. Play cash matches against other players or other teams and make money playing league.',
                headerClass: 'lolWagerPage',
            },
            headToHead: {
                path: '/games/LoL/head-to-head',
                title: 'League of Legends Head-to-Head',
                description:
                    'League of Legends XP matches and scrims. Find every scrim across the world to ensure you have the highest quality practice.',
                headerClass: 'codh2hPage',
            },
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
        hub: {
            title: 'Rocket League',
            heading: 'Rocket League',
            eyebrow: 'PC · Console · Crossplay',
            description:
                'Rocket League tournaments, leagues, LANs, head-to-head, and wagers to make money playing RL. Compete in events to prove your skill.',
            headerClass: 'rlGamePage',
        },
        sections: {
            leagues: {
                path: '/games/RocketLeague/leagues',
                title: 'Rocket League Leagues',
                heading: 'Rocket League Leagues',
                description:
                    'Every single Rocket League league from across the world. Find what league suits your playstyle whether you are an amateur player, high school student, or a college student.',
                headerClass: 'rlLeaguePage',
            },
            wagers: {
                path: '/games/RocketLeague/wagers',
                title: 'Rocket League Wagers',
                description:
                    'Find the best Rocket League wager sites. Compare platforms like Checkmate Gaming, Gamer Saloon, and Ewagers to wager on your Rocket League skills.',
                headerClass: 'lansPage',
            },
            headToHead: {
                path: '/games/RocketLeague/head-to-head',
                title: 'Rocket League Head-to-Head',
                description:
                    'Rocket League free to play scrim, XP, and head to head matches. Compete for free and climb the ladder to improve your Rocket League skills or simply to have fun.',
                headerClass: 'rlh2hPage',
            },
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
        hub: {
            title: 'Valorant',
            heading: 'Valorant',
            eyebrow: 'PC',
            description:
                'Find Valorant esports events. Browse head-to-head scrim finders, leagues, and wager platforms for Valorant players of all skill levels.',
            headerClass: 'valGamePage',
        },
        sections: {
            leagues: {
                path: '/games/Valorant/leagues',
                title: 'Valorant Leagues',
                heading: 'Valorant Leagues',
                description:
                    'Find Valorant leagues for all skill levels. Browse corporate, collegiate, and high school Valorant leagues including NECC, CECC, College Valorant League, and more.',
                headerClass: 'valLeaguePage',
            },
            wagers: {
                path: '/games/Valorant/wagers',
                title: 'Valorant Wagers',
                description:
                    'Find Valorant wager platforms. Compare Ewagers for Valorant money matches. Wager on your Valorant skills against other players worldwide.',
                headerClass: 'codh2hPage',
            },
            headToHead: {
                path: '/games/Valorant/head-to-head',
                title: 'Valorant Head-to-Head',
                description:
                    'Find the best Valorant scrim and head-to-head platforms. Compare Gankster GG, Esport Scrim, Collegiate Valorant Hub, and Pracc for practice matches.',
                headerClass: 'rlh2hPage',
            },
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
        hub: {
            title: 'Counter-Strike',
            heading: 'Counter-Strike 2',
            eyebrow: 'PC',
            description:
                'Counter-Strike 2 Leagues, LANs, Wagers, Head-To-Head, and Tournaments all in one place. Try the true competitive experience today.',
            headerClass: 'cs2GamePage',
        },
        sections: {
            leagues: {
                path: '/games/CS2/leagues',
                title: 'Counter-Strike Leagues',
                heading: 'Counter-Strike 2 Leagues',
                description:
                    'Counter-Strike 2 leagues to prove your CS2 talent and compete like the pros. Join a league today and win huge cash prize pools.',
                headerClass: 'cs2LeaguePage',
            },
            wagers: {
                path: '/games/CS2/wagers',
                title: 'Counter-Strike Wagers',
                description:
                    'Wagers for Counter-Strike 2 players looking to make money gaming. Play for $ and showcase your earnings.',
                headerClass: 'cs2WagersPage',
            },
            headToHead: {
                path: '/games/CS2/head-to-head',
                title: 'Counter-Strike Head-to-Head',
                description:
                    'Counter-Strike 2 XP matches. Find every provider across the globe to choose the best competition for your playstyle.',
                headerClass: 'cs2h2hPage',
            },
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
