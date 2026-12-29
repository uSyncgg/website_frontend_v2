import type { Game, GameSectionKey } from 'data/games';
import type { ApiResponse } from 'types/api';
import { buildEventPath } from 'utils/eventPaths';

export type VerifiedEvents = ApiResponse<'/events/{game}/verified', 'get'>;
export type VerifiedEventsByType = ApiResponse<'/events/{event_type}/verified/event/type', 'get'>;

export type VerifiedRow = {
    name: string;
    tag: string;
    path: string;
};

type VerifiedBoardEntry = Pick<Game, 'name' | 'apiName' | 'sections'>;

const SECTION_TAG_SUFFIX: Record<GameSectionKey, string> = {
    leagues: 'league',
    lans: 'LAN',
    tournaments: 'tournament',
    wagers: 'wagers',
    headToHead: 'head-to-head',
};

// Which /events/{game}/verified response buckets feed which catalog section.
const SECTION_EVENT_BUCKETS: Partial<Record<GameSectionKey, string[]>> = {
    leagues: ['league_parent_events', 'league_events'],
    wagers: ['wager_events'],
    headToHead: ['xp_events'],
    lans: ['lan_events'],
};

// Rows for a verifiedBoard built from a single /events/{type}/verified/event/type
// fetch. Like /events/{game}/verified, the payload is bucketed by event kind
// (e.g. { league_events: [...] }), not a flat array. Each event's own `game`
// field is matched back to the catalog entry with that `apiName`, to find the
// right link prefix and to build the tag; an event with no matching `game`
// (or a game not in this catalog) is skipped rather than guessed at.
export const liveVerifiedRowsForType = (
    payload: VerifiedEventsByType | null | undefined,
    entries: readonly VerifiedBoardEntry[],
    section: GameSectionKey,
    { tagSection = true }: { tagSection?: boolean } = {},
): VerifiedRow[] => {
    if (!payload) return [];

    const buckets = SECTION_EVENT_BUCKETS[section] ?? [];

    return buckets
        .flatMap((bucket) => payload[bucket] ?? [])
        .flatMap((event) => {
            const entry = entries.find((e) => e.apiName === event.game);
            const sectionPath = entry?.sections[section]?.path;
            if (!sectionPath) return [];

            return [
                {
                    name: event.name,
                    tag: tagSection ? `${event.game} ${SECTION_TAG_SUFFIX[section]}` : event.game,
                    path: buildEventPath(sectionPath, event.path),
                },
            ];
        });
};

// Rows for a verifiedBoard built from live /events/{game}/verified data
// (see useVerifiedBoardRows, which samples and caches from the full result).
export const liveVerifiedRowsFor = (
    sections: GameSectionKey | GameSectionKey[],
    entries: readonly VerifiedBoardEntry[],
    eventsByGame: Record<string, VerifiedEvents | null> | null | undefined,
): VerifiedRow[] => {
    const wanted = Array.isArray(sections) ? sections : [sections];
    if (!eventsByGame) return [];

    return entries.flatMap((entry) => {
        const payload = entry.apiName && eventsByGame[entry.apiName];
        if (!payload) return [];

        return wanted.flatMap((section) => {
            const sectionPath = entry.sections[section]?.path;
            if (!sectionPath) return [];

            const buckets = SECTION_EVENT_BUCKETS[section] ?? [];
            return buckets
                .flatMap((bucket) => payload[bucket] ?? [])
                .map((item) => ({
                    name: item.name,
                    tag: `${entry.name} ${SECTION_TAG_SUFFIX[section]}`,
                    path: buildEventPath(sectionPath, item.path),
                }));
        });
    });
};
