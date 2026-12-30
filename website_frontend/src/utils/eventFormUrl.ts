import { GAMES } from 'data/games';

// The event form's address. The open Draft Event and step are in its query, so refresh and the
// back button keep a host's place.

export const EVENT_FORM_PATH = '/host/event-form';

/** A step keeps its name in the URL when the step numbers change. */
export type StepName = 'basics' | 'format' | 'details' | 'admins' | 'entry-fee' | 'review';

type EventFormAddress = { draftId?: string | null; step?: StepName; type?: string; game?: string };

/** `type` and `game` (as the site's pages name it) fill in a new event. */
export const eventFormUrl = ({ draftId, step, type, game }: EventFormAddress = {}): string => {
    const params = new URLSearchParams();
    if (draftId) params.set('draft', draftId);
    if (step) params.set('step', step);
    if (type) params.set('type', type);
    if (game) params.set('game', game);
    const query = params.toString();
    return query ? `${EVENT_FORM_PATH}?${query}` : EVENT_FORM_PATH;
};

const POSTABLE_TYPES = ['tournament', 'lan', 'convention'] as const;

/** What an address to the form says, with a type or game nothing can be posted for left out. */
export const readEventFormParams = (params: URLSearchParams) => {
    const type = params.get('type');
    const game = params.get('game')?.toLowerCase();
    return {
        draftId: params.get('draft'),
        step: params.get('step'),
        eventType: POSTABLE_TYPES.find((postable) => postable === type),
        game: GAMES.find(({ apiName, name }) => [apiName.toLowerCase(), name.toLowerCase()].includes(game ?? ''))
            ?.bracketKey,
    };
};
