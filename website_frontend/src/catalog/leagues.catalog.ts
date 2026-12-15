/**
 * Catalog config for /leagues. Same shape as games.catalog.ts — see that
 * file's header comment for the full field reference.
 *
 * Unlike the /games catalog, each entry here is scoped to ONE section
 * (leagues), so `entry.path` and `entry.sections.leagues` point at the same
 * place: the game's leagues page directly, matching the real site's existing
 * per-type listing pages (Leagues.js linked straight to /games/{game}/leagues,
 * not to the game hub).
 */

import { gamesInSection, SECTION_LABELS, type GameSectionKey } from 'data/games';

export const SECTIONS: { key: GameSectionKey; label: string }[] = [{ key: 'leagues', label: SECTION_LABELS.leagues }];

export const leaguesCatalog = {
    key: 'leagues',

    hero: {
        eyebrow: '200+ Leagues',
        headline: 'Pick your league.',
        accent: 'Find your division.',
        lede: 'Every competitive league on uSync, sorted by game — open brackets, invite-only divisions, and everything between.',
    },

    // Rows are fetched live from /events/leagues/verified/event/type and
    // sampled down — see CatalogIndex and useVerifiedBoardRowsByType.
    heroAside: {
        type: 'verifiedBoard',
        label: 'Verified league organizers',
        eventType: 'leagues',
        section: 'leagues',
        tagSection: false,
    },

    search: {
        param: 'q',
        label: 'Search titles',
        placeholder: 'Search titles',
    },

    facet: {
        param: 'genre',
        allLabel: 'All genres',
        field: 'genre',
    },

    heading: 'Leagues by title',
    sections: SECTIONS,

    entries: gamesInSection('leagues'),
};
