/**
 * Catalog config for /games.
 *
 * This and the Game model are the only domain-specific files in the catalog pattern. Every component
 * under components/Catalog* is driven by a config of this shape, so standing up
 * a second catalog (real-life sports, for example) means writing a new config
 * here and pointing a page at it — no new components.
 *
 * Shape:
 *   hero      { eyebrow, headline, accent, lede } — the text hero
 *   heroAside optional panel beside the hero, discriminated by `type`:
 *             { type: 'verifiedBoard', label, rows[] } — a static, hand-
 *               maintained board (see catalog/verifiedOrganizers.js). Omit
 *               entirely rather than inventing rows — see lans/tournaments
 *               catalogs, where no verified data exists for that type yet.
 *             { type: 'verifiedBoard', label, sections[] } — a board built
 *               live, one request per entry's `apiName`, from
 *               /events/{game}/verified (see verifiedOrganizers.js's
 *               `liveVerifiedRowsFor` and useVerifiedBoardRows).
 *             { type: 'verifiedBoard', label, eventType, section, tagSection }
 *               — a board built live from a single /events/{type}/verified/
 *               event/type fetch spanning every game (see
 *               verifiedOrganizers.js's `liveVerifiedRowsForType` and
 *               useVerifiedBoardRowsByType) — see leagues.catalog.ts.
 *             { type: 'cta', eyebrow, body, buttonLabel, path } — a plain
 *               call-to-action, for when the verified-board slot has nothing
 *               real to show but the space is worth using for something else.
 *   search    { param, label, placeholder }       — omit to drop the search box
 *   facet     { param, allLabel, field }          — omit to drop the chip row.
 *             `field` names the entry property the chips filter on, and the
 *             chip set is derived from the distinct values present. Chips are
 *             multi-select — any number can be active, matches are OR'd.
 *   heading   label for the section rule above the grid
 *   sections  the taxonomy, in display order. Each entry lists the subset it
 *             actually has; anything absent is hidden rather than linked to a
 *             "coming soon" dead end.
 *   entries   the catalog items, from the Game model (data/games.ts). A
 *             section is "available" iff the entry's `sections` has it.
 */

import { GAMES, SECTION_LABELS, type GameSectionKey } from 'data/games';

export const SECTIONS: { key: GameSectionKey; label: string }[] = [
    { key: 'leagues', label: SECTION_LABELS.leagues },
    { key: 'lans', label: SECTION_LABELS.lans },
    { key: 'tournaments', label: SECTION_LABELS.tournaments },
    { key: 'wagers', label: SECTION_LABELS.wagers },
    { key: 'headToHead', label: SECTION_LABELS.headToHead },
];

export const gamesCatalog = {
    key: 'games',

    hero: {
        // Not "Supported titles" — that already heads the grid below.
        eyebrow: '7 Game Titles',
        headline: 'Pick your title.',
        accent: 'Find a real event.',
        lede: 'Every league, LAN, tournament, wager and head-to-head on uSync, sorted by game.',
    },

    // Rows are fetched live per entry's `apiName` — see CatalogIndex and
    // catalog/verifiedOrganizers.js's `liveVerifiedRowsFor`.
    heroAside: {
        type: 'verifiedBoard',
        label: 'Verified organizers',
        sections: ['leagues', 'wagers'],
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

    heading: 'Supported titles',
    sections: SECTIONS,

    entries: GAMES,
};
