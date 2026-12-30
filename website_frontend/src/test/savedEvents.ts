import type { SavedDraftFields } from 'services/eventDrafts';

// Draft Events as the API gives them back.

export const NEW_YORK = 'America/New_York';

export const savedTournament = {
    hostProfile: 'hostpub',
    hosting: 'listed',
    eventType: 'tournament',
    name: 'Friday Cup',
    externalUrl: 'https://example.gg/friday-cup',
    game: 'call_of_duty',
    teamSize: '4v4',
    startsAt: '2027-03-06T00:00:00Z',
    timezone: NEW_YORK,
    endDate: '2027-03-07',
} as const;

/** What the form saves for a hosted event whose host changes none of its settings. */
export const hostedDefaults: SavedDraftFields = {
    format: 'single_elim',
    platform: 'pc_allowed',
    bestOf: 3,
    maxEntrants: 16,
    noShowMinutes: 10,
    signupForm: { playerFields: ['Discord'], questions: [] },
};

/** Its host has picked neither Free nor Paid yet. */
export const unpricedHostedTournament: SavedDraftFields = {
    ...hostedDefaults,
    hostProfile: 'hostpub',
    hosting: 'hosted',
    eventType: 'tournament',
    name: 'Friday Cup',
    game: 'call_of_duty',
    gameTitle: 'black_ops_7',
    gameMode: 'hardpoint',
    ruleset: 'cdl',
    teamSize: '4v4',
    startsAt: '2027-03-06T00:00:00Z',
    timezone: NEW_YORK,
};
