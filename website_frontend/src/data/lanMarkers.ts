import { GAMES, type Game, type LansSection } from 'data/games';
import type { ApiSchema } from 'types/api';
import { buildEventPath } from 'utils/eventPaths';

export type LanGroup = {
    name: string;
    label: string;
    color: string;
    path: string;
};

export type LanMarkerEvent = Pick<ApiSchema<'LansOut'>, 'name' | 'path' | 'lat' | 'long'> & { game?: string };

export type LanMarker = {
    lat: number;
    lng: number;
    name: string;
    link: string;
    game: string | undefined;
};

type GameWithLans = Game & { sections: { lans: LansSection } };

// Conventions aren't a game, but the API files their LANs under this name as if they were.
export const CONVENTIONS = 'Conventions';

// What the LAN map groups LANs by, in legend order: each game with a LANs section, then conventions.
// `name` is the API's, and `path` is the page listing that group's LANs.
export const LAN_GROUPS: LanGroup[] = [
    // @ts-expect-error -- a type predicate must return a boolean, but filter() only needs a truthy value
    ...GAMES.filter((game): game is GameWithLans => game.sections.lans).map(
        ({ apiName, name, sections: { lans } }) => ({
            name: apiName,
            label: name,
            color: lans.mapColor,
            path: lans.path,
        }),
    ),
    { name: CONVENTIONS, label: 'Other', color: '#e07b27', path: '/other-lans' },
];

export const findLanGroup = (name: string | undefined) => LAN_GROUPS.find((group) => group.name === name);

const hasCoordinates = (event: LanMarkerEvent) =>
    Number.isFinite(event.lat) && Number.isFinite(event.long) && (event.lat !== 0 || event.long !== 0);

// Converts one LAN event from the API into the marker shape LanMap expects.
// Pass `game` (the API game name) when the event itself doesn't carry one
// (single-game fetches); events from useAllLanEvents already carry it.
const toLanMarker = (event: LanMarkerEvent): LanMarker => ({
    lat: event.lat,
    lng: event.long,
    name: event.name,
    link: buildEventPath('/lans', event.path),
    game: event.game,
});

export const toLanMarkers = (events: LanMarkerEvent[] | null | undefined, game?: string): LanMarker[] =>
    (events || []).filter(hasCoordinates).map((e) => toLanMarker(game ? { ...e, game } : e));
