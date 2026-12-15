import { GAMES } from 'data/games';
import { buildEventPath } from 'utils/eventPaths';

// Conventions aren't a game, but the API files their LANs under this name as if they were.
export const CONVENTIONS = 'Conventions';

// What the LAN map groups LANs by, in legend order: each game with a LANs section, then conventions.
// `name` is the API's, and `path` is the page listing that group's LANs.
export const LAN_GROUPS = [
    ...GAMES.filter((game) => game.sections.lans)
        .sort((a, b) => a.sections.lans.mapOrder - b.sections.lans.mapOrder)
        .map(({ apiName, name, sections: { lans } }) => ({
            name: apiName,
            label: name,
            color: lans.mapColor,
            path: lans.path,
        })),
    { name: CONVENTIONS, label: 'Other', color: '#e07b27', path: '/other-lans' },
];

const hasCoordinates = (event) =>
    Number.isFinite(event.lat) && Number.isFinite(event.long) && (event.lat !== 0 || event.long !== 0);

// Converts one LAN event from the API into the marker shape LanMap expects.
// Pass `game` (the API game name) when the event itself doesn't carry one
// (single-game fetches); events from useAllLanEvents already carry it.
const toLanMarker = (event) => ({
    lat: event.lat,
    lng: event.long,
    name: event.name,
    link: buildEventPath('/lans', event.path),
    game: event.game,
});

export const toLanMarkers = (events, game) =>
    (events || []).filter(hasCoordinates).map((e) => toLanMarker(game ? { ...e, game } : e));
