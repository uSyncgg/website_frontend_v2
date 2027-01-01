import { generatePath } from 'react-router';
import type { StepName } from 'utils/eventFormUrl';
import type { ProfileSummary, ProfileType } from 'utils/profiles';

// The addresses that take an id, path or query, and the wallet's. The route table and the links to them share these
// patterns, so they can't drift apart. Fixed links are written where they're used, each article has its own fixed
// route, and the game pages' addresses are in the game data.

/** Full paths, so a route using one has to be in the main route table: inside a nested <Routes> it never matches. */
export const ROUTE_PATHS = {
    bracket: '/brackets/:eventId',
    match: '/brackets/:eventId/matches/:matchId',
    createEvent: '/host/events/new',
    manageEvent: '/host/events/:eventId',
    eventEntrants: '/host/events/:eventId/entrants',
    eventSeeding: '/host/events/:eventId/seeding',
    eventBracket: '/host/events/:eventId/bracket',
    eventIssueQueue: '/host/events/:eventId/queue',
    eventDashboard: '/dashboard',
    editListedEvent: '/host/listed/:eventId/edit',
    convertListedEvent: '/host/listed/:eventId/convert',
    claimEvent: '/claim-event/:eventId',
    team: '/teams/:teamId',
    ownProfile: '/profile',
    profile: '/profile/:publicId/:username?',
    stats: '/profile/:publicId/:username/stats/:game?',
    settings: '/settings/profile/:type',
    addProfile: '/settings/profile/add/:type',
    passes: '/passes/*',
    passPayment: '/passes/order/:passOrderId/payment',
    passReceipt: '/passes/order/:passOrderId/receipt',
    adminAnalytics: '/admin/analytics',
    staffPassPage: '/admin/passes/:eventId',
    lan: '/lans/*',
    tournament: '/tournaments/*',
} as const;

export const bracketUrl = (eventId: string) => generatePath(ROUTE_PATHS.bracket, { eventId });
export const matchUrl = (eventId: string, matchId: string) => generatePath(ROUTE_PATHS.match, { eventId, matchId });

export const manageEventUrl = (eventId: string) => generatePath(ROUTE_PATHS.manageEvent, { eventId });
export const eventEntrantsUrl = (eventId: string) => generatePath(ROUTE_PATHS.eventEntrants, { eventId });
export const eventSeedingUrl = (eventId: string) => generatePath(ROUTE_PATHS.eventSeeding, { eventId });
export const eventBracketUrl = (eventId: string) => generatePath(ROUTE_PATHS.eventBracket, { eventId });
export const eventIssueQueueUrl = (eventId: string) => generatePath(ROUTE_PATHS.eventIssueQueue, { eventId });

/** Takes the event's own id, not its bracket's. */
export const editListedEventUrl = (eventId: string) => generatePath(ROUTE_PATHS.editListedEvent, { eventId });
/** As editListedEventUrl. `field` is the one to go to on the step. */
export const convertListedEventUrl = (
    eventId: string,
    { step, field }: Pick<EventFormAddress, 'step' | 'field'> = {},
): string =>
    formStepUrl(
        generatePath(ROUTE_PATHS.convertListedEvent, { eventId }),
        new URLSearchParams(step ? { step } : {}),
        field,
    );

type EventDashboardTab = 'entered' | 'teams' | 'hosting' | 'archived';
export const eventDashboardUrl = (tab?: EventDashboardTab) =>
    tab ? `${ROUTE_PATHS.eventDashboard}?tab=${tab}` : ROUTE_PATHS.eventDashboard;

export const claimEventUrl = (eventId: string) => generatePath(ROUTE_PATHS.claimEvent, { eventId });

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
export const createEventUrl = ({ draftId, from, step, field, type, game }: EventFormAddress = {}): string => {
    const params = new URLSearchParams();
    if (draftId) params.set('draft', draftId);
    else if (from) params.set('from', from);
    if (step) params.set('step', step);
    if (type) params.set('type', type);
    if (game) params.set('game', game);
    return formStepUrl(ROUTE_PATHS.createEvent, params, field);
};

const formStepUrl = (path: string, params: URLSearchParams, field: string | undefined): string => {
    const query = params.toString();
    return `${path}${query ? `?${query}` : ''}${field ? `#${field}` : ''}`;
};

export const teamUrl = (teamId: string) => generatePath(ROUTE_PATHS.team, { teamId });

type LinkedProfile = Pick<ProfileSummary, 'public_id' | 'username'>;

/** The id finds the profile. Its page adds the username, or corrects one that has changed since. */
export const profileUrl = ({ public_id, username }: Pick<LinkedProfile, 'public_id'> & Partial<LinkedProfile>) =>
    generatePath(ROUTE_PATHS.profile, { publicId: public_id, username });
/** Without a game, the stats in all of them. */
export const statsUrl = ({ public_id, username }: LinkedProfile, gameSlug?: string | null) =>
    generatePath(ROUTE_PATHS.stats, { publicId: public_id, username, game: gameSlug });
/** Goes through the signed-in user's own profile, because a notification doesn't know its reader's address. */
export const walletUrl = () => `${ROUTE_PATHS.ownProfile}#wallet`;

export const settingsUrl = (type: ProfileType) => generatePath(ROUTE_PATHS.settings, { type });
export const addProfileUrl = (type: ProfileType) => generatePath(ROUTE_PATHS.addProfile, { type });

// An event's path can have several parts, so it goes in as it is. The API gives it with or without its first slash.
const withoutFirstSlash = (eventPath: string) => eventPath.replace(/^\//, '');

export const passesUrl = (eventPath: string) => generatePath(ROUTE_PATHS.passes, { '*': withoutFirstSlash(eventPath) });
export const passPaymentUrl = (passOrderId: string) => generatePath(ROUTE_PATHS.passPayment, { passOrderId });
export const passReceiptUrl = (passOrderId: string) => generatePath(ROUTE_PATHS.passReceipt, { passOrderId });

/** uSync staff's Claims tab, with every claim or only those on one listing. */
export const claimsTabUrl = (listingId?: string) =>
    `${ROUTE_PATHS.adminAnalytics}?${new URLSearchParams({ tab: 'claims', ...(listingId && { listing: listingId }) })}`;
export const staffPassesTabUrl = () => `${ROUTE_PATHS.adminAnalytics}?tab=passes`;
export const staffPassPageUrl = (eventId: string) => generatePath(ROUTE_PATHS.staffPassPage, { eventId });

export const lanUrl = (path: string) => generatePath(ROUTE_PATHS.lan, { '*': withoutFirstSlash(path) });
export const tournamentUrl = (path: string) => generatePath(ROUTE_PATHS.tournament, { '*': withoutFirstSlash(path) });

/** Has no pattern, because each article has its own fixed route. */
export const articleUrl = (slug: string) => `/more/articles/${slug}`;
