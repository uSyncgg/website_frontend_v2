import { useCallback, useEffect, useSyncExternalStore } from 'react';
import apiClient from './apiClient';
import { getApiErrorMessage } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { allMatches, type BuiltBracket, type BuiltMatch } from 'utils/bracket';
import { eventPoolBreakdown, type EventMoneyInputs, type EventPoolBreakdown } from 'utils/eventPool';
import { isListedLan, type EventType } from 'utils/hostEvents';
import type { AxiosResponse } from 'axios';
import { changeEventAddress } from './addresses';
import type { EventAddress } from './addresses';
import type { OwnImages } from './eventDrafts';
import type { ApiQuery, ApiResponse, ApiSchema } from 'types/api';

export type HostedEvent = ApiSchema<'EventOut'>;
export type Entrant = ApiSchema<'EntrantOut'>;
export type EventSummary = ApiSchema<'EventSummary'>;
export type HostedEventCard = ApiSchema<'HostedEventCard'>;
export type BracketMeta = ApiSchema<'MetaOut'>;
export type Ruleset = ApiSchema<'RulesetMeta'>;
export type MatchView = ApiSchema<'MatchView'>;

// The generated types require request fields that have a default, but the backend lets a request leave them out.
type WithOptional<Fields, Defaulted extends keyof Fields> = Omit<Fields, Defaulted> & Partial<Pick<Fields, Defaulted>>;
export type MatchRuling = WithOptional<ApiSchema<'Ruling'>, 'forfeit'>;

export type EventCallResult = { event: HostedEvent; error?: undefined } | { event?: undefined; error: string };

export type PayoutStatus = { state: 'paid'; at: string | null } | { state: 'due'; at: string };

// Each list's response by its key, so useDiscoverEvents gives cards and the other lists give summaries.
type PageResponses = {
    hosting: ApiResponse<'/brackets/hosting', 'get'>;
    entered: ApiResponse<'/brackets/entered', 'get'>;
    [discoverKey: `discover:${string}`]: ApiResponse<'/brackets/discover', 'get'>;
};
type PageKey = keyof PageResponses;
const isPageKey = (key: string): key is PageKey =>
    key === 'hosting' || key === 'entered' || key.startsWith('discover:');
type EventPage<Key extends PageKey> = {
    path?: string;
    events: PageResponses[Key]['events'][number][];
    nextCursor: string | null;
    loading: boolean;
};

type ListedPage<Key extends PageKey> = EventPage<Key> & { loadMore: () => Promise<void> | '' | null };

type BracketState = {
    // null once the backend says there's no such event.
    events: Partial<Record<string, HostedEvent | null>>;
    pages: { [Key in PageKey]?: EventPage<Key> };
    meta: BracketMeta | null;
    error: string;
};

// Bracket hosting, backed by the backend's /brackets routes. The backend builds every bracket
// and works out every rule (who can report, when a no-show unlocks, whether a result can still
// be disputed); this file only fetches, caches and sends. A full event (GET /brackets/:id):
// { id, name, eventType, game, gameTitle, gameMode, format, formatLabel, teamSize, bestOf,
//   finalBestOf, startsAt, stage: 'registration' | 'seeding' | 'live' | 'complete' | 'paid_out' | 'cancelled',
//   entrants: [{ id, name, captain, status: 'signed_up' | 'needs_players', teamId, teamName, players, rosterSize }],
//   bracket: { status, format, seeds, built, matches: { [code]: view } } | null,
//   canManage, isEventOwner, openIssues, viewerEntrantId, viewerCanAct, viewerActsFor: [entrant ids],
//   money: { entryFeeCents, prizeFunding: 'guaranteed' | 'entry_funded' | null, guaranteeCents,
//            guaranteeFunded, hostCutBps, payoutStructure: [bps], platformFeeBps, poolCents,
//            cancelledAt, cancelReason, payoutDueAt, paidOutAt },
//   standings: [{ entrantId, placement, prizeCents }] (best first, once the bracket is complete) }
// An entry fee is per player and taken from wallets as the team signs up (payMode 'team': the
// captain pays for everyone; 'each': every player pays their own, needing Auto-Pay on). A
// cancelled event (stage 'cancelled') is read-only; everyone was refunded. Entrants can share a
// placement. An event with money pays out 24 hours after its standings last changed (as long as
// nothing is open in its admin queue): prizeCents fills in, stage becomes 'paid_out' and paidOutAt
// dates it; after that the event is read-only too.
// Every entrant is a team's, and every entrant takes a spot (there's no waitlist). One that lost a
// picked player is 'needs_players' until its captain picks someone else; still short when the
// bracket is published, it's dropped. In a solo event (1v1) a team can enter several of its
// players, one entrant each, named after the player.
// where each match view is { state, reportedBy, issues, reports?, noShowUnlocksAt,
//   disputeClosesAt, canAct, canReport, canReportNoShow, canDispute, chatId? }. canAct: the
//   viewer may act in this match (any picked player of a side); reports (event owners, event
//   admins, uSync staff and anyone on a side); chatId (event owners, event admins, uSync staff
//   and the chat's members): the match's open chat, see services/chats.ts.
//
// Lists (hosting, entered) are pages of summaries, not full events.
//
// A small shared cache keeps every page showing the same copy: reads fill it, and every write
// puts the event the API returns back into it. Writes resolve to their result, or to null when
// they fail - the error is kept in the store for <BracketError /> to show. ruleOnMatch and
// revertDecision are the exceptions: see eventCallReturningError.

// ---- cache -----------------------------------------------------------------

let state: BracketState = { events: {}, pages: {}, meta: null, error: '' };
const listeners = new Set<() => void>();

const set = (change: (current: BracketState) => Partial<BracketState>) => {
    state = { ...state, ...change(state) };
    listeners.forEach((fn) => fn());
};

const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

const put = (event: HostedEvent) => {
    set((s) => ({ events: { ...s.events, [event.id]: event } }));
    return event;
};

export const useBracketError = () => useSyncExternalStore(subscribe, () => state.error);
export const clearBracketError = () => set(() => ({ error: '' }));

const run = async <Data>(request: Promise<AxiosResponse<Data>>) => {
    try {
        const res = await request;
        // 204 No Content (a delete) comes back with an empty body: that's a success too.
        return res.status === 204 || res.data === '' || res.data == null ? true : res.data;
    } catch (err) {
        set(() => ({ error: getApiErrorMessage(err) }));
        return null;
    }
};

// A write can move the event between lists, so those are refreshed along with the cache.
const cacheEvent = (event: HostedEvent) => {
    put(event);
    refreshPages();
    return event;
};

// An event a write outside this module returned (e.g. a listed LAN's playoff), so pages showing it refresh.
export const showEvent = (event: HostedEvent): HostedEvent => cacheEvent(event);

/** Shows a hosted event's changed image, then loads the event again for the images its pages show. */
export const showOwnImages = (id: string, changed: Partial<OwnImages>): void => {
    set((s) => {
        const event = s.events[id];
        return event?.ownImages
            ? { events: { ...s.events, [id]: { ...event, ownImages: { ...event.ownImages, ...changed } } } }
            : {};
    });
    void fetchEvent(id);
};

const eventCall = async (request: Promise<AxiosResponse<HostedEvent>>): Promise<HostedEvent | null> => {
    const event = await run(request);
    if (!event || typeof event !== 'object') return null;
    return cacheEvent(event);
};

// Returns the error instead of storing it: <BracketError /> sits at the top of the page, far from
// the match's dialog or the decision's row the failure belongs to, and a dialog covers it.
const eventCallReturningError = async (request: Promise<AxiosResponse<HostedEvent>>): Promise<EventCallResult> => {
    try {
        const response = await request;
        return { event: cacheEvent(response.data) };
    } catch (error) {
        return { error: getApiErrorMessage(error) };
    }
};

const url = (id: string, rest = '') => `/brackets/${encodeURIComponent(id)}${rest}`;

// ---- one event -------------------------------------------------------------

/** The event as it is now, without keeping it for other pages. Throws if it can't be loaded. */
export const getHostedEvent = (id: string): Promise<HostedEvent> =>
    apiClient.get<ApiResponse<'/brackets/{event_id}', 'get'>>(url(id)).then((res) => res.data);

/** Loads the event for every page that shows it. False if it couldn't, so they still show it as it was. */
export const fetchEvent = async (id: string): Promise<boolean> => {
    try {
        put(await getHostedEvent(id));
        return true;
    } catch (err) {
        if (apiErrorStatus(err) === 404) set((s) => ({ events: { ...s.events, [id]: null } }));
        return false;
    }
};

// One event: undefined while loading, null if it doesn't exist. Refreshes every 30 seconds while
// the tab is visible, and straight away when you come back to it, so live brackets pick up the
// other side's reports and the host's calls.
export const useHostEvent = (id: string | null | undefined): HostedEvent | null | undefined => {
    useEffect(() => {
        if (!id) return undefined;
        void fetchEvent(id);
        const tick = () => {
            if (document.visibilityState === 'visible') void fetchEvent(id);
        };
        const t = setInterval(tick, 30000);
        document.addEventListener('visibilitychange', tick);
        return () => {
            clearInterval(t);
            document.removeEventListener('visibilitychange', tick);
        };
    }, [id]);
    return useSyncExternalStore(subscribe, () => (id ? state.events[id] : undefined));
};

// ---- lists: pages of summaries ---------------------------------------------------
//
// A summary: { id, name, eventType, game, gameTitle, format, formatLabel, teamSize, startsAt,
// stage, maxEntrants, signedUp, needsPlayers, canManage, isEventOwner, openIssues, viewerEntrantId,
// viewerEntrantName, viewerMatch: { id, opponent } | null, winner, viewerPlace, viewerPrizeCents }.

const EMPTY_PAGE = { events: [], nextCursor: null, loading: true };

// The dashboard and the profile have the account's own listed LANs, with their brackets, among its listed events.
const WITHOUT_OWN_LISTED = { own_listed: false } satisfies ApiQuery<'/brackets/hosting', 'get'>;

const loadPage = async <Key extends PageKey>(key: Key, path: string, more = false) => {
    const current = state.pages[key];
    const cursor = more ? current?.nextCursor : null;
    if (more && !cursor) return;
    try {
        const res = await apiClient.get<PageResponses[Key]>(path, {
            params: { ...(key === 'hosting' && WITHOUT_OWN_LISTED), ...(cursor && { cursor }) },
        });
        set((s) => ({
            pages: {
                ...s.pages,
                [key]: {
                    path,
                    events: more ? [...(s.pages[key]?.events ?? []), ...res.data.events] : res.data.events,
                    nextCursor: res.data.nextCursor,
                    loading: false,
                },
            },
        }));
    } catch {
        set((s) => ({
            pages: {
                ...s.pages,
                [key]: { path, events: s.pages[key]?.events ?? [], nextCursor: null, loading: false },
            },
        }));
    }
};

// Reload the first page of every list on screen (after a write that may have changed them).
const refreshPages = () => {
    Object.entries(state.pages).forEach(([key, page]) => isPageKey(key) && page?.path && void loadPage(key, page.path));
};

const usePage = <Key extends PageKey>(key: Key, path: string | null): ListedPage<Key> => {
    useEffect(() => {
        if (path) void loadPage(key, path);
    }, [key, path]);
    const page = useSyncExternalStore(subscribe, () => state.pages[key]);
    const loadMore = useCallback(() => path && loadPage(key, path, true), [key, path]);
    return { ...(page ?? EMPTY_PAGE), loadMore };
};

// Events the signed in account runs or helps run (any view), but for the brackets of listed LANs it owns.
export const useHostEvents = () => usePage('hosting', '/brackets/hosting');

// Events the account is in (playing, or through a team it owns, captains or plays on).
export const useEnteredEvents = () => usePage('entered', '/brackets/entered');

// The Hosted Events a game's Leagues / LANs / Tournaments page lists (GET /brackets/discover),
// soonest first, 6 at a time. Public. A card: { id, name, eventType, hostProfile, hostName, game,
// gameTitle, gameMode, format, formatLabel, teamSize, startsAt, platform, locationType, venue,
// entryFeeCents, prizeFunding, guaranteeCents, poolCents, signedUp, maxEntrants, stage }.
export const DISCOVER_PAGE_SIZE = 6;
export const useDiscoverEvents = (gameKey: string | null | undefined, type: EventType | undefined) => {
    const params =
        gameKey && type ? new URLSearchParams({ game: gameKey, type, limit: String(DISCOVER_PAGE_SIZE) }) : null;
    return usePage(`discover:${gameKey}:${type}`, params ? `/brackets/discover?${params}` : null);
};

// ---- the event form's options -------------------------------------------------------

// { games: [{ key, name, titles: [{ key, name, year, modes }], modes: [{ key, name }] }],
//   formats: [{ key, label, description, hasFinal, minEntrants }] } - fetched once.
let metaRequest: Promise<void> | null = null;
export const useBracketMeta = () => {
    useEffect(() => {
        if (state.meta || metaRequest) return;
        metaRequest = apiClient
            .get<ApiResponse<'/brackets/meta', 'get'>>('/brackets/meta')
            .then((res) => set(() => ({ meta: res.data })))
            .catch(() => {
                metaRequest = null;
            });
    }, []);
    return useSyncExternalStore(subscribe, () => state.meta);
};

// The modes a host can pick for a game (an entry from meta.games) and title: the title's own, or
// all of the game's until a title is picked.
export const modesFor = (
    gameEntry: Pick<ApiSchema<'GameMeta'>, 'modes' | 'titles'> | null | undefined,
    titleKey: string | null | undefined,
): ApiSchema<'ModeMeta'>[] => {
    const title = gameEntry?.titles.find(({ key }) => key === titleKey);
    return (gameEntry?.modes ?? []).filter(({ key }) => !title || title.modes.includes(key));
};

// The rulesets a host can pick for a game (an entry from meta.games) and title: the game's
// general ones plus the title's own. Once there are any, the event has to pick one.
export const rulesetsFor = (
    gameEntry: Pick<ApiSchema<'GameMeta'>, 'rulesets'> | null | undefined,
    titleKey: string | null | undefined,
): Ruleset[] => (gameEntry?.rulesets ?? []).filter((r) => !r.title || r.title === titleKey);

type GamePicks = { gameTitle: string; gameMode: string; ruleset: string };

// What's picked for a game, without what this game, or this title of it, doesn't have. The API
// refuses those, and a game without titles, modes or rulesets has no field to remove them in.
export const fittingPicks = (
    gameEntry: ApiSchema<'GameMeta'> | null | undefined,
    { gameTitle, gameMode, ruleset }: GamePicks,
): GamePicks => {
    const fittingTitle = gameEntry?.titles.some(({ key }) => key === gameTitle) ? gameTitle : '';
    return {
        gameTitle: fittingTitle,
        gameMode: modesFor(gameEntry, fittingTitle).some(({ key }) => key === gameMode) ? gameMode : '',
        ruleset: rulesetsFor(gameEntry, fittingTitle).some(({ key }) => key === ruleset) ? ruleset : '',
    };
};

// ---- reading an event ---------------------------------------------------------

// Every match is played: Completed, or Paid-Out once its prizes are paid.
export const isFinished = (event: Pick<HostedEvent, 'stage'>): boolean =>
    event.stage === 'complete' || event.stage === 'paid_out';

// Players a team needs for this event: '4v4' -> 4.
export const teamSizeOf = (event: Pick<HostedEvent, 'teamSize'>): number =>
    Number(String(event.teamSize).split('v')[0]) || 1;

export const isSolo = (event: Pick<HostedEvent, 'teamSize'>): boolean => teamSizeOf(event) === 1;

// An entrant that lost a picked player and needs another before the bracket is published.
export const needsPlayers = (_event: unknown, entrant: Pick<Entrant, 'status'>): boolean =>
    entrant.status === 'needs_players';

export const signedUpEntrants = (event: Pick<HostedEvent, 'entrants'>): Entrant[] =>
    event.entrants.filter((e) => e.status === 'signed_up');

export const entrantsNeedingPlayers = (event: Pick<HostedEvent, 'entrants'>): Entrant[] =>
    event.entrants.filter((e) => e.status === 'needs_players');

// Every entrant takes a spot, signed up or not.
export const isFull = (event: Pick<HostedEvent, 'maxEntrants' | 'entrants'>): boolean =>
    event.maxEntrants != null && event.entrants.length >= event.maxEntrants;

export const isLive = (event: Pick<HostedEvent, 'stage'>): boolean => event.stage === 'live' || isFinished(event);

export const isBeforeLive = (event: Pick<HostedEvent, 'stage'>): boolean =>
    ['registration', 'seeding'].includes(event.stage);

/** Whether a hosted event's name, images and such can still change. A listed LAN's bracket has none of its own. */
export const canChangeDetails = (event: Pick<HostedEvent, 'listedLan' | 'stage'>): boolean =>
    !isListedLan(event) && event.stage !== 'paid_out' && event.stage !== 'cancelled';

// The server refuses a hosted event's delay once the bracket is live: entrants would get a
// misleading notice. A listed LAN's bracket keeps its delay: its stages are #170's.
export const canDelayStart = (event: Pick<HostedEvent, 'listedLan' | 'stage'>): boolean =>
    isListedLan(event) || isBeforeLive(event);

// ---- money ------------------------------------------------------------------

export const hasEntryFee = (event: Pick<HostedEvent, 'money'> | null | undefined): boolean =>
    !!event?.money?.entryFeeCents;

// utils/eventPool stays free of event shapes, so it takes the Team Size as a number, not '4v4'.
export const eventMoneyInputs = (event: Pick<HostedEvent, 'money' | 'teamSize'>): EventMoneyInputs => ({
    ...event?.money,
    teamSize: teamSizeOf(event),
});

// The event's Event Pool breakdown (Platform Fee, Host Cut, Prize Pool, placement rows) for the
// entrants signed up so far; teams that need players don't count.
export const currentEventPool = (event: Pick<HostedEvent, 'money' | 'teamSize' | 'entrants'>): EventPoolBreakdown =>
    eventPoolBreakdown(eventMoneyInputs(event), signedUpEntrants(event).length);

// Whether the event's prizes are paid out, or when they will be.
// { state: 'paid', at } | { state: 'due', at } | null (no money, or not finished yet).
export const payoutStatus = (event: Pick<HostedEvent, 'money' | 'stage'>): PayoutStatus | null => {
    const money = event?.money;
    if (!money?.prizeFunding || event.stage === 'cancelled') return null;
    if (event.stage === 'paid_out') return { state: 'paid', at: money.paidOutAt };
    if (money.payoutDueAt) return { state: 'due', at: money.payoutDueAt };
    return null;
};

// What the viewer sees and may do in one match (from the server), or {} for one not underway.
export const matchView = (
    event: Pick<HostedEvent, 'bracket'>,
    match: Pick<BuiltMatch, 'id'> | null | undefined,
): Partial<MatchView> => (match && event.bracket?.matches?.[match.id]) || {};

// 'ready' | 'awaiting' | 'disputed' | 'no_show' | 'locked' | the match's own status.
export const matchState = (event: Pick<HostedEvent, 'bracket'>, match: Pick<BuiltMatch, 'id' | 'status'>): string =>
    matchView(event, match).state ?? match.status;

// The viewer's match that's waiting to be played, or null.
export const viewerMatch = (
    event: Pick<HostedEvent, 'viewerEntrantId'>,
    built: BuiltBracket | null | undefined,
): BuiltMatch | null => {
    const me = event.viewerEntrantId;
    if (!me || !built) return null;
    return allMatches(built).find((m) => m.status === 'ready' && (m.a === me || m.b === me)) ?? null;
};

// ---- writes ----------------------------------------------------------------

export const updateEvent = (id: string, fields: ApiSchema<'EventUpdate'>) =>
    eventCall(apiClient.patch<ApiResponse<'/brackets/{event_id}', 'patch'>>(url(id), fields));

export type HostedDetails = Pick<ApiSchema<'EventUpdate'>, 'name' | 'description'>;

/** Throws when it's refused, unlike updateEvent, for a form that says why beside the field. */
export const saveHostedDetails = async (id: string, changes: HostedDetails): Promise<void> => {
    const { data } = await apiClient.patch<ApiResponse<'/brackets/{event_id}', 'patch'>>(url(id), changes);
    cacheEvent(data);
};

type MovedLan = {
    address: EventAddress;
    /** False if pages still show its old place and start. */
    isReloaded: boolean;
};

/** Moves a hosted LAN, and loads it again for its new place and start. Throws when it's refused. */
export const moveHostedLan = async (id: string, pick: ApiSchema<'AddressPickIn'>): Promise<MovedLan> => {
    const address = await changeEventAddress(id, pick);
    return { address, isReloaded: await fetchEvent(id) };
};

export const deleteEvent = async (id: string) => {
    const ok = await run(apiClient.delete<ApiResponse<'/brackets/{event_id}', 'delete'>>(url(id)));
    if (ok) {
        set((s) => ({ events: { ...s.events, [id]: null } }));
        refreshPages();
    }
    return ok;
};

// The backend tells everyone entered.
export const delayStart = (id: string, startsAt: string, reason: string) =>
    eventCall(
        apiClient.post<ApiResponse<'/brackets/{event_id}/delays', 'post'>>(url(id, '/delays'), { startsAt, reason }),
    );

// { teamId, players (exactly the team size in profile public ids, picked by the team's owner or a
// captain), email, answers, pass }
export const register = (id: string, fields: ApiSchema<'Registration'>) =>
    eventCall(
        apiClient.post<ApiResponse<'/brackets/{event_id}/registration', 'post'>>(url(id, '/registration'), fields),
    );

// The captain changes who plays, until the bracket is published. entrantId says which entrant
// when they have several (a team's entrants in a solo event).
export const setPlayers = (id: string, players: string[], entrantId: string | null = null) =>
    eventCall(
        apiClient.put<ApiResponse<'/brackets/{event_id}/registration/players', 'put'>>(
            url(id, '/registration/players'),
            { players, entrantId },
        ),
    );

export const unregister = (id: string, entrantId: string | null = null) =>
    eventCall(
        apiClient.delete<ApiResponse<'/brackets/{event_id}/registration', 'delete'>>(
            url(id, '/registration'),
            entrantId ? { params: { entrantId } } : undefined,
        ),
    );

// The host or an admin removes an entrant.
export const removeEntrant = (id: string, entrantId: string) =>
    eventCall(
        apiClient.delete<ApiResponse<'/brackets/{event_id}/entrants/{entrant_id}', 'delete'>>(
            url(id, `/entrants/${entrantId}`),
        ),
    );

// Saves the draft seeding; the event that comes back carries the server-built preview.
export const saveBracketDraft = (id: string, seeds: string[]) =>
    eventCall(apiClient.put<ApiResponse<'/brackets/{event_id}/bracket', 'put'>>(url(id, '/bracket'), { seeds }));

// If the entrants changed since the draft was seeded, the server rebuilds the draft and refuses
// (409): reload the event so the host reviews the new bracket before publishing again.
export const publishBracket = async (id: string) => {
    const event = await eventCall(
        apiClient.post<ApiResponse<'/brackets/{event_id}/bracket/publish', 'post'>>(url(id, '/bracket/publish')),
    );
    if (!event) await fetchEvent(id);
    return event;
};

export const resetBracket = (id: string) =>
    eventCall(apiClient.delete<ApiResponse<'/brackets/{event_id}/bracket', 'delete'>>(url(id, '/bracket')));

/** Throws a listed LAN's published bracket away, to seed it again. The server refuses once a match has a result. */
export const resetPublishedBracket = (id: string) =>
    eventCall(
        apiClient.delete<ApiResponse<'/brackets/{event_id}/bracket/published', 'delete'>>(
            url(id, '/bracket/published'),
        ),
    );

// The host calls the event off: every entry fee and the guaranteed prize are refunded. Final.
export const cancelEvent = (id: string) =>
    eventCall(apiClient.post<ApiResponse<'/brackets/{event_id}/cancel', 'post'>>(url(id, '/cancel')));

// A captain asks teammates (profile public ids) to turn Auto-Pay on, so the team can sign up
// with each player paying their own fee. Resolves to true, or null on failure.
export const requestAutoPay = (id: string, teamId: string, players: string[]) =>
    run(
        apiClient.post<ApiResponse<'/brackets/{event_id}/auto-pay-requests', 'post'>>(url(id, '/auto-pay-requests'), {
            teamId,
            players,
        }),
    );

// ---- playing ------------------------------------------------------------------

const matchUrlOf = (id: string, code: string, rest: string) => url(id, `/matches/${encodeURIComponent(code)}${rest}`);

// A side reports its score; when both name the same winner, that winner advances.
export const reportScore = (id: string, code: string, scoreA: number, scoreB: number) =>
    eventCall(
        apiClient.post<ApiResponse<'/brackets/{event_id}/matches/{match_id}/reports', 'post'>>(
            matchUrlOf(id, code, '/reports'),
            { scoreA, scoreB },
        ),
    );

export const reportNoShow = (id: string, code: string) =>
    eventCall(
        apiClient.post<ApiResponse<'/brackets/{event_id}/matches/{match_id}/no-show', 'post'>>(
            matchUrlOf(id, code, '/no-show'),
        ),
    );

// Within 5 minutes of a result, before the next match is reported: freezes the next match.
export const disputeResult = (id: string, code: string) =>
    eventCall(
        apiClient.post<ApiResponse<'/brackets/{event_id}/matches/{match_id}/dispute', 'post'>>(
            matchUrlOf(id, code, '/dispute'),
        ),
    );

// Host / admin: { action: 'award' | 'clear' | 'uphold', scoreA?, scoreB?, forfeit? }. Final.
export const ruleOnMatch = (id: string, code: string, ruling: MatchRuling) =>
    eventCallReturningError(
        apiClient.post<ApiResponse<'/brackets/{event_id}/matches/{match_id}/ruling', 'post'>>(
            matchUrlOf(id, code, '/ruling'),
            ruling,
        ),
    );

export const getDecisions = (id: string) =>
    apiClient.get<ApiResponse<'/brackets/{event_id}/decisions', 'get'>>(url(id, '/decisions')).then((res) => res.data);

export const revertDecision = (id: string, decisionId: string) =>
    eventCallReturningError(
        apiClient.post<ApiResponse<'/brackets/{event_id}/decisions/{decision_id}/revert', 'post'>>(
            url(id, `/decisions/${decisionId}/revert`),
        ),
    );

// ---- the admin queue ------------------------------------------------------------

// { open: [issue], closed: [issue] }, oldest open first.
export const getQueue = (id: string) =>
    apiClient.get<ApiResponse<'/brackets/{event_id}/issues', 'get'>>(url(id, '/issues')).then((res) => res.data);

// "Go to issue": resolves to { matchId }, or throws with "Another admin claimed this" /
// "This notification has been resolved".
export const claimIssue = (id: string, issueId: string) =>
    apiClient
        .post<ApiResponse<'/brackets/{event_id}/issues/{issue_id}/claim', 'post'>>(url(id, `/issues/${issueId}/claim`))
        .then((res) => res.data);

export const dismissIssue = (id: string, issueId: string) =>
    apiClient
        .post<ApiResponse<'/brackets/{event_id}/issues/{issue_id}/dismiss', 'post'>>(
            url(id, `/issues/${issueId}/dismiss`),
        )
        .then((res) => res.data);

// ---- admins ------------------------------------------------------------------

// The host invites a player profile (by public_id) to help run the event; they accept from the bell.
export const inviteAdmin = (id: string, profilePublicId: string) =>
    eventCall(
        apiClient.post<ApiResponse<'/brackets/{event_id}/admins', 'post'>>(url(id, '/admins'), {
            profile: profilePublicId,
        }),
    );

// The host removes an admin or cancels an invite; an admin can also step down.
export const removeAdmin = (id: string, adminId: string) =>
    eventCall(
        apiClient.delete<ApiResponse<'/brackets/{event_id}/admins/{admin_id}', 'delete'>>(
            url(id, `/admins/${adminId}`),
        ),
    );

// Admin invites waiting on the signed in account: [{ id, eventId, eventName, game, startsAt, host }].
export const getAdminInvites = () =>
    apiClient.get<ApiResponse<'/brackets/admin-invites', 'get'>>('/brackets/admin-invites').then((res) => res.data);

// Accept or decline; resolves to the invites still waiting. Accepting refreshes the lists.
export const respondAdminInvite = async (inviteId: string, accept: boolean) => {
    const res = await apiClient.post<ApiResponse<'/brackets/admin-invites/{invite_id}', 'post'>>(
        `/brackets/admin-invites/${inviteId}`,
        { accept },
    );
    if (accept) refreshPages();
    return res.data;
};
