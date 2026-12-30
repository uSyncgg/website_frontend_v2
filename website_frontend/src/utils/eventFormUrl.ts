import { GAMES } from 'data/games';
import { POSTABLE_EVENT_TYPES } from './hostEvents';

// The event form's address. The open Draft Event and step are in its query, so refresh and the
// back button keep a host's place. Links people saved to the form before this one are at the same address.
// They can also name a `profile`, which nothing reads: an account has one host profile, and events are
// posted from it.

export const EVENT_FORM_PATH = '/host/events/new';

/** A step keeps its name in the URL when the step numbers change. */
const STEP_NAMES = ['basics', 'format', 'details', 'admins', 'entry-fee', 'review'] as const;
export type StepName = (typeof STEP_NAMES)[number];

type EventFormAddress = {
    draftId?: string | null;
    from?: string | null;
    step?: StepName | null;
    field?: string;
    type?: string | null;
    game?: string | null;
};

/**
 * `field` is the one to go to on the step. `from` is the hosted event a new one starts as a copy of, and
 * only counts without a Draft Event. `type` and `game` (as the site's pages name it) fill in a new event.
 */
export const eventFormUrl = ({ draftId, from, step, field, type, game }: EventFormAddress = {}): string => {
    const params = new URLSearchParams();
    if (draftId) params.set('draft', draftId);
    else if (from) params.set('from', from);
    if (step) params.set('step', step);
    if (type) params.set('type', type);
    if (game) params.set('game', game);
    const query = params.toString();
    return `${EVENT_FORM_PATH}${query ? `?${query}` : ''}${field ? `#${field}` : ''}`;
};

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
