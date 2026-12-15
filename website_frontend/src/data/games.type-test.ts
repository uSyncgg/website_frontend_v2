// Type tests for Game, checked by `npm run type-check`. Nothing imports this file, so it never ships.
import type { Game } from './games';

const complete = {
    slug: 'some-game',
    name: 'Some Game',
    apiName: 'Some Game',
    bracketKey: 'some_game',
    path: '/games/some-game',
    genre: 'FPS',
    image: 'some-game.webp',
};

export const noSections: Game = { ...complete, sections: {} };

// @ts-expect-error Every game says which Game Sections it has, even if that's none.
export const missingField: Game = complete;

export const missingSectionPath: Game = {
    ...complete,
    // @ts-expect-error A Game Section needs its page's path.
    sections: { leagues: {} },
};

export const missingMapColor: Game = {
    ...complete,
    // @ts-expect-error A game with LANs needs its color and place on the LAN map.
    sections: { lans: { path: '/games/some-game/lans' } },
};

export const unknownSection: Game = {
    ...complete,
    // @ts-expect-error The head-to-head section is `headToHead`.
    sections: { h2h: { path: '/games/some-game/head-to-head' } },
};
