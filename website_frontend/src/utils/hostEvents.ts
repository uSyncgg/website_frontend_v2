import { GAMES } from 'data/games';
import type { ApiSchema } from 'types/api';

type EventOut = ApiSchema<'EventOut'>;

export type EventType = 'league' | 'lan' | 'tournament';

export type EventContext = {
    type?: EventType;
    game?: string;
};

// The kinds of hosted event, by name. LANs are always in person. Wagers and head-to-head aren't
// hosted (for now), so those pages don't get the "Add your event" button.
export const EVENT_TYPES: Partial<Record<string, string>> = {
    league: 'League',
    lan: 'LAN',
    tournament: 'Tournament',
};

// Hosts can't post leagues for now: the API refuses them. Leagues posted before still show.
export const POSTABLE_EVENT_TYPES: EventType[] = ['lan', 'tournament'];

// The Event Dashboard (everyone signed in): Entered and Hosting tabs.
export const EVENT_DASHBOARD_PATH = '/dashboard';
export const HOSTING_DASHBOARD_PATH = `${EVENT_DASHBOARD_PATH}?tab=hosting`;

// Tournaments can only be posted for Call of Duty for now (the only title with a tournaments page).
const tournamentGame = GAMES.find((game) => game.sections.tournaments);
if (!tournamentGame?.sections.tournaments) throw new Error('No game has a tournaments section.');
export const TOURNAMENT_GAME: string = tournamentGame.apiName;
export const TOURNAMENT_GAME_KEY: string = tournamentGame.bracketKey;
export const TOURNAMENT_PAGE_PATH: string = tournamentGame.sections.tournaments.path;

// Game Section key -> event type.
const SECTION_TYPES: Partial<Record<string, EventType>> = { leagues: 'league', lans: 'lan', tournaments: 'tournament' };

/**
 * The event type and game a page is about, from its URL: /games/call-of-duty/leagues (and any
 * league under it) is { type: 'league', game: 'Call of Duty' }, and
 * /tournaments/call-of-duty-tournaments is a Call of Duty tournament. Pages outside those
 * sections give {}.
 */
export const eventContextFromPath = (pathname: string): EventContext => {
    const path = pathname.toLowerCase();
    for (const game of GAMES) {
        for (const [section, { path: sectionPath }] of Object.entries(game.sections)) {
            const base: string = sectionPath.toLowerCase();
            if (SECTION_TYPES[section] && (path === base || path.startsWith(`${base}/`))) {
                return { type: SECTION_TYPES[section], game: game.apiName };
            }
        }
    }
    return {};
};

// "Call of Duty: Black Ops 7", or just the game when no title was picked.
export const gameDisplayName = (event: Pick<EventOut, 'game' | 'gameTitle'>): string => {
    if (!event.gameTitle) return event.game;
    return event.gameTitle.toLowerCase().startsWith(event.game.toLowerCase().split(' ')[0])
        ? event.gameTitle
        : `${event.game}: ${event.gameTitle}`;
};

// A listed LAN's bracket: uSync staff run it for a LAN held elsewhere, so nothing a hosted event's host
// sets (entry, prize money, restrictions, team limits, no-show timer) applies to it.
export const isListedLan = (event: Pick<EventOut, 'listedLan'>): boolean => !!event.listedLan;

// The prize as the event states it, or '' when there's none: blank, or zero however it's written ("0", "$0.00").
export const statedPrize = (event: { prize?: string | null }): string => {
    const text = String(event.prize ?? '').trim();
    const amount = text.replace(/[$,\s]/g, '');
    return amount !== '' && Number(amount) === 0 ? '' : text;
};

export const PLATFORMS: Partial<Record<string, string>> = { pc_allowed: 'PC allowed', console_only: 'Console only' };

// A match's own page (who you play, rules, maps, reporting).
export const matchUrl = (eventId: string, matchId: string): string =>
    `/brackets/${encodeURIComponent(eventId)}/matches/${encodeURIComponent(matchId)}`;
