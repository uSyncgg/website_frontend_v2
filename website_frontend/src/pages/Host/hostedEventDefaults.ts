import type { ApiSchema } from 'types/api';

export type SignupForm = Required<ApiSchema<'SignupForm'>>;

// Gamertag is always asked for; Discord and Twitter / X are the only other IDs.
export const PLAYER_FIELD_OPTIONS = ['Discord', 'Twitter / X'];

/** What a hosted event is unless its host changes it. A number that's off by default is what its input starts at. */
export const HOSTED_DEFAULTS = {
    format: 'single_elim',
    platform: 'pc_allowed',
    bestOf: 3,
    finalBestOf: 5,
    maxEntrants: 16,
    minEntrants: 4,
    noShowMinutes: 10,
    signupForm: { playerFields: ['Discord'], questions: [] } satisfies SignupForm,
};
