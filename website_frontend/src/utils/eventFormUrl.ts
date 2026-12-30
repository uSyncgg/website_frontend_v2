import { GAMES } from 'data/games';
import { createEventUrl, ROUTE_PATHS } from 'routes/routePaths';
import { POSTABLE_EVENT_TYPES } from './hostEvents';

// The event form's address. The open Draft Event and step are in its query, so refresh and the
// back button keep a host's place. Links people saved to the form before this one are at the same address.
// They can also name a `profile`, which nothing reads: an account has one host profile, and events are
// posted from it.

export const EVENT_FORM_PATH = ROUTE_PATHS.createEvent;

/** A step keeps its name in the URL when the step numbers change. */
const STEP_NAMES = ['basics', 'format', 'details', 'admins', 'entry-fee', 'review'] as const;
export type StepName = (typeof STEP_NAMES)[number];

/** Links still using this move to `createEventUrl`. */
export const eventFormUrl = createEventUrl;

// No page of the site is about conventions only, but they can be posted.
const POSTABLE_TYPES = [...POSTABLE_EVENT_TYPES, 'convention'] as const;

/** What an address to the form says, without a step it doesn't have, or a type or game nothing can be posted for. */
export const readEventFormParams = (params: URLSearchParams) => {
    const draftId = params.get('draft');
    const type = params.get('type');
    const game = params.get('game')?.toLowerCase();
    return {
        draftId,
        from: draftId ? null : params.get('from') || null,
        step: STEP_NAMES.find((name) => name === params.get('step')) ?? null,
        eventType: POSTABLE_TYPES.find((postable) => postable === type),
        game: GAMES.find(({ apiName, name }) => [apiName.toLowerCase(), name.toLowerCase()].includes(game ?? ''))
            ?.bracketKey,
    };
};
