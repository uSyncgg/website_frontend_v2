import apiClient from './apiClient';

// These types mirror the backend's Pydantic schemas (app/schemas/staff_passes.py), which are the contract and
// describe each field. Responses are checked against them on the way in: players, socials and custom answers are
// whatever the buyer typed, so a page never renders a shape it doesn't expect.

export interface StaffPassEventHeader {
    id: string;
    name: string;
    date: string;
    path: string;
}

export interface StaffPassEventSummary extends StaffPassEventHeader {
    tier_count: number;
    total_paid: number;
    total_capacity: number | null;
    sold_out: boolean;
}

export interface StaffPassEventsOut {
    generated_at: string;
    events: StaffPassEventSummary[];
}

// Charged-back pass orders are stored as refunded, so there's no chargeback status to filter by.
export const PASS_ORDER_STATUSES = ['paid', 'pending', 'payment_failed', 'canceled', 'expired', 'refunded'] as const;
export type PassOrderStatus = (typeof PASS_ORDER_STATUSES)[number];

export interface StaffPassCounts {
    paid: number;
    held: number;
}

export interface StaffPassTier extends StaffPassCounts {
    id: string;
    name: string;
    price_cents: number;
    team_size: number;
    is_active: boolean;
    capacity: number | null;
    remaining: number | null;
    limited_by_shared_capacity: boolean;
    shared_pass_capacity_id: string | null;
    custom_field_labels: Record<string, string>;
    player_field_labels: Record<string, string>;
}

export interface StaffSharedPassCapacity extends StaffPassCounts {
    id: string;
    name: string;
    capacity: number;
    remaining: number;
}

export type PassAnswers = Record<string, string | boolean>;
export type PassPlayer = Record<string, string | PassAnswers>;

export interface StaffPassOrder {
    id: string;
    pass_tier_id: string;
    pass_tier: string;
    team_name: string | null;
    contact_username: string | null;
    contact_email: string;
    org_twitter: string | null;
    players: PassPlayer[];
    custom_field_answers: PassAnswers;
    paid_at: string | null;
    price_cents: number;
    platform_fee_cents: number;
    total_cents: number;
    status: PassOrderStatus;
    stripe_payment_intent_id: string | null;
}

export const BRACKET_STATUSES = ['draft', 'published', 'complete'] as const;
export type BracketStatus = (typeof BRACKET_STATUSES)[number];

// The bracket of the listed LAN's main event, on a hidden hosted event. status is "draft" until
// published, including before any seeding is saved.
export interface StaffPassBracket {
    public_id: string;
    status: BracketStatus;
}

export interface StaffPassBracketCreate {
    format: string;
    best_of: number;
    // Elimination formats only; ignored for the others.
    final_best_of: number | null;
    // Groups + Double Elimination only, where both are required (2-26 groups, odd best of 1-9);
    // the backend rejects them for every other format.
    group_count?: number;
    group_best_of?: number;
    starts_at: string;
}

// A format from /admin/passes/bracket-formats: hosted event creation's formats plus the listed-only ones.
export interface BracketFormatOption {
    key: string;
    label: string;
    hasFinal: boolean;
}

export const ENTRANT_SOURCES = ['pass_order', 'hand_added'] as const;
export type EntrantSource = (typeof ENTRANT_SOURCES)[number];

// One entrant of the listed LAN's bracket: a team from a paid competitor pass order, or one staff
// added by hand. purchased_name is the team name as bought (null for hand-added entrants).
export interface StaffPassEntrant {
    id: string;
    source: EntrantSource;
    pass_order_id: string | null;
    name: string;
    purchased_name: string | null;
    gamertags: string[];
    excluded: boolean;
}

// A pass order entrant bought under a name another entrant already had, so it entered numbered
// ("Alpha (2)"). Staff check whether it's the same team as duplicate_of.
export interface StaffPassPossibleDuplicate {
    entrant_id: string;
    duplicate_of: string;
}

// The entrant list, reconciled with the paid pass orders by the backend on each load while the
// bracket is a draft.
export interface StaffPassEntrantsOut {
    bracket: StaffPassBracket;
    team_size: number;
    entrants: StaffPassEntrant[];
    possible_duplicates: StaffPassPossibleDuplicate[];
}

// A team staff add by hand. Blank gamertags are dropped by the backend.
export interface StaffPassEntrantAdd {
    name: string;
    gamertags: string[];
}

// An edit to an entrant: only the fields sent change. excluded is for pass order entrants only.
export interface StaffPassEntrantChange {
    name?: string;
    gamertags?: string[];
    excluded?: boolean;
}

export interface StaffPassEventOut {
    generated_at: string;
    event: StaffPassEventHeader;
    pass_tiers: StaffPassTier[];
    shared_pass_capacities: StaffSharedPassCapacity[];
    pass_orders: StaffPassOrder[];
    // Null until staff create one.
    bracket: StaffPassBracket | null;
}

export interface StaffPlayoffStandingsRow {
    id: string;
    place: number;
    played: number;
    wins: number;
    losses: number;
    diff: number;
    tied: boolean;
}

export interface StaffPlayoffGroup {
    name: string;
    standings: StaffPlayoffStandingsRow[];
}

export interface StaffPlayoffTie {
    entrants: string[];
    group: string | null;
    place: number;
}

// Two entrants of the same group who meet in winners round 1, the better seed first. Staff may still build it.
export interface StaffPlayoffRematch {
    entrants: string[];
    group: string;
}

export interface StaffPlayoffPreviewOut {
    groups: StaffPlayoffGroup[];
    winners: string[];
    losers: string[];
    ties: StaffPlayoffTie[];
    rematches: StaffPlayoffRematch[];
}

// POST /admin/events/{public_id}/bracket/playoff/check: what a seeding staff are settling leads to.
export interface StaffPlayoffCheckOut {
    rematches: StaffPlayoffRematch[];
}

// POST /admin/events/{public_id}/bracket/playoff: the preview's seeds, with tied entrants in the order staff settled.
export interface StaffPlayoffBuild {
    winners: string[];
    losers: string[];
}

// GET /brackets/{id}'s EventOut, as the playoff build and reset return it: the fields the bracket pages read once it's
// cached. The backend sends more; the built bracket and match views are its own free-form shapes (drawn as sent).
export interface StaffPlayoffEventOut {
    id: string;
    name: string;
    format: string;
    formatLabel: string;
    formatMinEntrants: number;
    bestOf: number;
    finalBestOf: number | null;
    groupCount: number | null;
    groupBestOf: number | null;
    canManage: boolean;
    listedLan: boolean;
    entrants: { id: string; name: string }[];
    bracket: {
        status: BracketStatus;
        format: string;
        seeds: string[];
        built: Record<string, unknown>;
        matches: Record<string, { state: string }>;
        playoff: { built: boolean; resettable: boolean } | null;
    } | null;
}

type Guard<T> = (value: unknown) => value is T;

const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number => typeof value === 'number';
const isBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
const isStringOrNull = (value: unknown): value is string | null => value === null || isString(value);
const isNumberOrNull = (value: unknown): value is number | null => value === null || isNumber(value);
const isArrayOf =
    <T>(isItem: Guard<T>) =>
    (value: unknown): value is T[] =>
        Array.isArray(value) && value.every(isItem);
const isRecordOf =
    <T>(isItem: Guard<T>) =>
    (value: unknown): value is Record<string, T> =>
        isObject(value) && Object.values(value).every(isItem);

const isPassOrderStatus = (value: unknown): value is PassOrderStatus =>
    PASS_ORDER_STATUSES.some((status) => status === value);
const isPassAnswer = (value: unknown): value is string | boolean => isString(value) || isBoolean(value);
const isPassAnswers = isRecordOf(isPassAnswer);
const isPlayerField = (value: unknown): value is string | PassAnswers => isString(value) || isPassAnswers(value);
const isPassPlayer = isRecordOf(isPlayerField);
const isLabels = isRecordOf(isString);

const isPassEventHeader = (value: unknown): value is StaffPassEventHeader =>
    isObject(value) && isString(value.id) && isString(value.name) && isString(value.date) && isString(value.path);

const isPassEventSummary = (value: unknown): value is StaffPassEventSummary =>
    isPassEventHeader(value) &&
    isObject(value) &&
    isNumber(value.tier_count) &&
    isNumber(value.total_paid) &&
    isNumberOrNull(value.total_capacity) &&
    isBoolean(value.sold_out);

const isPassEventsOut = (value: unknown): value is StaffPassEventsOut =>
    isObject(value) && isString(value.generated_at) && isArrayOf(isPassEventSummary)(value.events);

const isPassCounts = (value: unknown): value is StaffPassCounts =>
    isObject(value) && isNumber(value.paid) && isNumber(value.held);

const isPassTier = (value: unknown): value is StaffPassTier =>
    isPassCounts(value) &&
    isObject(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isNumber(value.price_cents) &&
    isNumber(value.team_size) &&
    isBoolean(value.is_active) &&
    isNumberOrNull(value.capacity) &&
    isNumberOrNull(value.remaining) &&
    isBoolean(value.limited_by_shared_capacity) &&
    isStringOrNull(value.shared_pass_capacity_id) &&
    isLabels(value.custom_field_labels) &&
    isLabels(value.player_field_labels);

const isSharedPassCapacity = (value: unknown): value is StaffSharedPassCapacity =>
    isPassCounts(value) &&
    isObject(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isNumber(value.capacity) &&
    isNumber(value.remaining);

const isPassOrder = (value: unknown): value is StaffPassOrder =>
    isObject(value) &&
    isString(value.id) &&
    isString(value.pass_tier_id) &&
    isString(value.pass_tier) &&
    isStringOrNull(value.team_name) &&
    isStringOrNull(value.contact_username) &&
    isString(value.contact_email) &&
    isStringOrNull(value.org_twitter) &&
    isArrayOf(isPassPlayer)(value.players) &&
    isPassAnswers(value.custom_field_answers) &&
    isStringOrNull(value.paid_at) &&
    isNumber(value.price_cents) &&
    isNumber(value.platform_fee_cents) &&
    isNumber(value.total_cents) &&
    isPassOrderStatus(value.status) &&
    isStringOrNull(value.stripe_payment_intent_id);

const isBracketStatus = (value: unknown): value is BracketStatus => BRACKET_STATUSES.some((status) => status === value);

const isPassBracket = (value: unknown): value is StaffPassBracket =>
    isObject(value) && isString(value.public_id) && isBracketStatus(value.status);

const isPassEventOut = (value: unknown): value is StaffPassEventOut =>
    isObject(value) &&
    isString(value.generated_at) &&
    isPassEventHeader(value.event) &&
    isArrayOf(isPassTier)(value.pass_tiers) &&
    isArrayOf(isSharedPassCapacity)(value.shared_pass_capacities) &&
    isArrayOf(isPassOrder)(value.pass_orders) &&
    (value.bracket === null || isPassBracket(value.bracket));

const isEntrantSource = (value: unknown): value is EntrantSource => ENTRANT_SOURCES.some((source) => source === value);

const isPassEntrant = (value: unknown): value is StaffPassEntrant =>
    isObject(value) &&
    isString(value.id) &&
    isEntrantSource(value.source) &&
    isStringOrNull(value.pass_order_id) &&
    isString(value.name) &&
    isStringOrNull(value.purchased_name) &&
    isArrayOf(isString)(value.gamertags) &&
    isBoolean(value.excluded);

const isPossibleDuplicate = (value: unknown): value is StaffPassPossibleDuplicate =>
    isObject(value) && isString(value.entrant_id) && isString(value.duplicate_of);

const isPassEntrantsOut = (value: unknown): value is StaffPassEntrantsOut =>
    isObject(value) &&
    isPassBracket(value.bracket) &&
    isNumber(value.team_size) &&
    isArrayOf(isPassEntrant)(value.entrants) &&
    isArrayOf(isPossibleDuplicate)(value.possible_duplicates);

const isBracketFormatOption = (value: unknown): value is BracketFormatOption =>
    isObject(value) && isString(value.key) && isString(value.label) && isBoolean(value.hasFinal);

const isBracketFormats = (value: unknown): value is { formats: BracketFormatOption[] } =>
    isObject(value) && isArrayOf(isBracketFormatOption)(value.formats);

const isPlayoffStandingsRow = (value: unknown): value is StaffPlayoffStandingsRow =>
    isObject(value) &&
    isString(value.id) &&
    isNumber(value.place) &&
    isNumber(value.played) &&
    isNumber(value.wins) &&
    isNumber(value.losses) &&
    isNumber(value.diff) &&
    isBoolean(value.tied);

const isPlayoffGroup = (value: unknown): value is StaffPlayoffGroup =>
    isObject(value) && isString(value.name) && isArrayOf(isPlayoffStandingsRow)(value.standings);

const isPlayoffTie = (value: unknown): value is StaffPlayoffTie =>
    isObject(value) && isArrayOf(isString)(value.entrants) && isStringOrNull(value.group) && isNumber(value.place);

const isPlayoffRematch = (value: unknown): value is StaffPlayoffRematch =>
    isObject(value) && isArrayOf(isString)(value.entrants) && isString(value.group);

const isPlayoffPreview = (value: unknown): value is StaffPlayoffPreviewOut =>
    isObject(value) &&
    isArrayOf(isPlayoffGroup)(value.groups) &&
    isArrayOf(isString)(value.winners) &&
    isArrayOf(isString)(value.losers) &&
    isArrayOf(isPlayoffTie)(value.ties) &&
    isArrayOf(isPlayoffRematch)(value.rematches);

const isPlayoffCheck = (value: unknown): value is StaffPlayoffCheckOut =>
    isObject(value) && isArrayOf(isPlayoffRematch)(value.rematches);

const checked = <T>(isExpected: Guard<T>, what: string, value: unknown): T => {
    if (!isExpected(value)) throw new Error(`The backend sent ${what} in an unexpected shape.`);
    return value;
};

export const getStaffPassEvents = () =>
    apiClient
        .get<unknown>('/admin/passes/events')
        .then((response) => checked(isPassEventsOut, 'the pass events', response.data));

export const getStaffPassEvent = (eventId: string, status: PassOrderStatus) =>
    apiClient
        .get<unknown>(`/admin/passes/events/${encodeURIComponent(eventId)}`, { params: { status } })
        .then((response) => checked(isPassEventOut, 'a pass page', response.data));

export const createStaffPassBracket = (eventId: string, settings: StaffPassBracketCreate) =>
    apiClient
        .post<unknown>(`/admin/passes/events/${encodeURIComponent(eventId)}/bracket`, settings)
        .then((response) => checked(isPassBracket, 'the new bracket', response.data));

const entrantsUrl = (eventId: string) => `/admin/passes/events/${encodeURIComponent(eventId)}/bracket/entrants`;

export const getStaffPassEntrants = (eventId: string) =>
    apiClient
        .get<unknown>(entrantsUrl(eventId))
        .then((response) => checked(isPassEntrantsOut, 'the entrants', response.data));

export const addStaffPassEntrant = (eventId: string, entrant: StaffPassEntrantAdd) =>
    apiClient
        .post<unknown>(entrantsUrl(eventId), entrant)
        .then((response) => checked(isPassEntrantsOut, 'the entrants', response.data));

export const changeStaffPassEntrant = (eventId: string, entrantId: string, change: StaffPassEntrantChange) =>
    apiClient
        .patch<unknown>(`${entrantsUrl(eventId)}/${encodeURIComponent(entrantId)}`, change)
        .then((response) => checked(isPassEntrantsOut, 'the entrants', response.data));

export const removeStaffPassEntrant = (eventId: string, entrantId: string) =>
    apiClient
        .delete<unknown>(`${entrantsUrl(eventId)}/${encodeURIComponent(entrantId)}`)
        .then((response) => checked(isPassEntrantsOut, 'the entrants', response.data));

export const getBracketFormats = () =>
    apiClient
        .get<unknown>('/admin/passes/bracket-formats')
        .then((response) => checked(isBracketFormats, 'the bracket formats', response.data).formats);

const isMatchState = (value: unknown): value is { state: string } => isObject(value) && isString(value.state);

// Only what the staff pass page reads of the public bracket (GET /brackets/:id): its matches' states.
const isBracketMatches = (
    value: unknown,
): value is { bracket: { matches: Record<string, { state: string }> } | null } =>
    isObject(value) &&
    (value.bracket === null || (isObject(value.bracket) && isRecordOf(isMatchState)(value.bracket.matches)));

// Whether any match of a listed LAN's bracket has a result, which stops staff unpublishing it.
export const staffPassBracketHasResults = (publicId: string) =>
    apiClient.get<unknown>(`/brackets/${encodeURIComponent(publicId)}`).then((response) => {
        const { bracket } = checked(isBracketMatches, 'the bracket', response.data);
        return bracket !== null && Object.values(bracket.matches).some((match) => match.state === 'complete');
    });

// Throws a published bracket away and puts it back to seeding. The backend refuses once a match has a result.
export const unpublishStaffPassBracket = (publicId: string) =>
    apiClient.delete<unknown>(`/admin/events/${encodeURIComponent(publicId)}/bracket`).then(() => undefined);

// The proposed playoff seeding of a listed LAN's Groups + Double Elimination bracket, from its final group standings.
// The backend refuses (409) while any group match has no result.
export const getStaffPlayoffPreview = (publicId: string) =>
    apiClient
        .get<unknown>(`/admin/events/${encodeURIComponent(publicId)}/bracket/playoff`)
        .then((response) => checked(isPlayoffPreview, 'the playoff preview', response.data));

// The winners round 1 group rematches a seeding staff are settling leads to, without building it. The backend refuses
// as it does the build (409, and 422 for seeds that differ from its proposal outside the flagged ties).
export const checkStaffPlayoff = (publicId: string, body: StaffPlayoffBuild) =>
    apiClient
        .post<unknown>(`/admin/events/${encodeURIComponent(publicId)}/bracket/playoff/check`, body)
        .then((response) => checked(isPlayoffCheck, 'the playoff check', response.data));

const isPlayoffState = (value: unknown): value is { built: boolean; resettable: boolean } =>
    isObject(value) && isBoolean(value.built) && isBoolean(value.resettable);

const isEventBracket = (value: unknown): value is StaffPlayoffEventOut['bracket'] =>
    value === null ||
    (isObject(value) &&
        isBracketStatus(value.status) &&
        isString(value.format) &&
        isArrayOf(isString)(value.seeds) &&
        isObject(value.built) &&
        isRecordOf(isMatchState)(value.matches) &&
        (value.playoff === null || isPlayoffState(value.playoff)));

const isEventEntrant = (value: unknown): value is { id: string; name: string } =>
    isObject(value) && isString(value.id) && isString(value.name);

const isPlayoffEvent = (value: unknown): value is StaffPlayoffEventOut =>
    isObject(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.format) &&
    isString(value.formatLabel) &&
    isNumber(value.formatMinEntrants) &&
    isNumber(value.bestOf) &&
    isNumberOrNull(value.finalBestOf) &&
    isNumberOrNull(value.groupCount) &&
    isNumberOrNull(value.groupBestOf) &&
    isBoolean(value.canManage) &&
    isBoolean(value.listedLan) &&
    isArrayOf(isEventEntrant)(value.entrants) &&
    isEventBracket(value.bracket);

// Builds the playoff bracket from the confirmed seeding and returns the event. The backend refuses (409) while a group
// match has no result or once it's built, and (422) seeds that differ from its proposal outside the flagged ties.
export const buildStaffPlayoff = (publicId: string, body: StaffPlayoffBuild) =>
    apiClient
        .post<unknown>(`/admin/events/${encodeURIComponent(publicId)}/bracket/playoff`, body)
        .then((response) => checked(isPlayoffEvent, 'the event', response.data));

// Resets the playoff bracket (deletes its seeding and matches) so group results can change, and returns the event. The
// backend refuses (409) once a playoff match has a result.
export const resetStaffPlayoff = (publicId: string) =>
    apiClient
        .delete<unknown>(`/admin/events/${encodeURIComponent(publicId)}/bracket/playoff`)
        .then((response) => checked(isPlayoffEvent, 'the event', response.data));
