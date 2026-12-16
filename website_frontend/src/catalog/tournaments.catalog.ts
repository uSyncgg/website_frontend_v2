/**
 * Catalog config for /tournaments. Same shape as games.catalog.ts — see that
 * file's header comment for the full field reference.
 *
 * Only Call of Duty has online tournaments (matches the existing site's
 * Tournaments.js, which lists only CoD) — its tournament data comes from a
 * live API (CodTournaments.js), not a static HostBanner list, and nothing in
 * that pipeline carries a "verified" flag, so there's no real data for a
 * verifiedBoard here and no `heroAside` at all. With one entry, a search box
 * and genre-chip row above a single card would just be noise, so `search`
 * and `facet` are both omitted too — this catalog is the pattern's minimum
 * shape, deliberately.
 */

import { gamesInSection, SECTION_LABELS, type GameSectionKey } from 'data/games';

export const SECTIONS: { key: GameSectionKey; label: string }[] = [
    { key: 'tournaments', label: SECTION_LABELS.tournaments },
];

export const tournamentsCatalog = {
    key: 'tournaments',

    hero: {
        eyebrow: 'Live Every Day',
        headline: 'Pick your bracket.',
        accent: 'Play today.',
        lede: 'Every ongoing tournament for your esports title, all in one place.',
    },

    heading: 'Tournaments by title',
    sections: SECTIONS,

    entries: gamesInSection('tournaments'),
};
