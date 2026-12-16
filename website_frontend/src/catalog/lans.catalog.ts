/**
 * Catalog config for /lans. Same shape as games.catalog.ts — see that file's
 * header comment for the full field reference.
 *
 * Lists only the titles with a LANs section in the Game model.
 *
 * Unlike leagues.catalog.ts, the hero's aside slot deliberately carries a
 * "All LANs" cta rather than a `verifiedBoard` — LANs are inherently
 * cross-title events, so the most useful thing to put next to a per-title
 * grid is a way off of it: the site's existing cross-title map view
 * (EventTypeImages page="All LANs" -> /lans/all), giving visitors a shortcut
 * straight to every upcoming LAN across every game on one map.
 */

import { gamesInSection, SECTION_LABELS, type GameSectionKey } from 'data/games';

export const SECTIONS: { key: GameSectionKey; label: string }[] = [{ key: 'lans', label: SECTION_LABELS.lans }];

export const lansCatalog = {
    key: 'lans',

    hero: {
        eyebrow: '100+ Yearly LANs',
        headline: 'Pick your LAN.',
        accent: 'Meet up and play.',
        lede: 'Esports LAN events for your favorite titles, from local venues to majors.',
    },

    heroAside: {
        type: 'cta',
        eyebrow: 'Every LAN, one map',
        body: 'Browse every upcoming LAN across every title on a single map.',
        buttonLabel: 'All LANs',
        path: '/lans/all',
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

    heading: 'LANs by title',
    sections: SECTIONS,

    entries: gamesInSection('lans'),
};
