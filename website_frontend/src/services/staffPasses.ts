import apiClient from './apiClient';
import type { ApiResponse, ApiSchema } from 'types/api';

// These types come from the backend's OpenAPI schema (app/schemas/staff_passes.py), which describes each field.
// Responses are still checked on the way in: players, socials and custom answers are whatever the buyer typed, so a
// page never renders a shape it doesn't expect.

export type StaffPassEventHeader = ApiSchema<'StaffPassEventHeader'>;
export type StaffPassEventSummary = ApiSchema<'StaffPassEventSummary'>;
export type StaffPassEventsOut = ApiSchema<'StaffPassEventsOut'>;

export type PassOrderStatus = ApiSchema<'StaffPassOrder'>['status'];
// The order the status filter lists them in. Charged-back pass orders are stored as refunded, so there's no chargeback
// status to filter by.
export const PASS_ORDER_STATUSES = [
    'paid',
    'pending',
    'payment_failed',
    'canceled',
    'expired',
    'refunded',
] as const satisfies readonly PassOrderStatus[];

export type StaffPassCounts = Pick<ApiSchema<'StaffPassTier'>, 'paid' | 'held'>;
export type StaffPassTier = ApiSchema<'StaffPassTier'>;
export type StaffSharedPassCapacity = ApiSchema<'StaffSharedPassCapacity'>;

export type StaffPassOrder = ApiSchema<'StaffPassOrder'>;
export type PassAnswers = StaffPassOrder['custom_field_answers'];
export type PassPlayer = StaffPassOrder['players'][number];

export type BracketStatus = ApiSchema<'StaffPassBracket'>['status'];
export const BRACKET_STATUSES = ['draft', 'published', 'complete'] as const satisfies readonly BracketStatus[];

// The bracket of the listed LAN's main event, on a hidden hosted event.
export type StaffPassBracket = ApiSchema<'StaffPassBracket'>;
export type StaffPassBracketCreate = ApiSchema<'StaffPassBracketCreate'>;

// A format from /admin/passes/bracket-formats: hosted event creation's formats plus the listed-only ones. Only the
// fields the bracket form reads, which are the ones checked on the way in.
export type BracketFormatOption = Pick<ApiSchema<'StaffPassBracketFormat'>, 'key' | 'label' | 'hasFinal'>;

export type EntrantSource = ApiSchema<'StaffPassEntrant'>['source'];
export const ENTRANT_SOURCES = ['pass_order', 'hand_added'] as const satisfies readonly EntrantSource[];

export type StaffPassEntrant = ApiSchema<'StaffPassEntrant'>;
export type StaffPassPossibleDuplicate = ApiSchema<'StaffPassPossibleDuplicate'>;
// The entrant list, reconciled with the paid pass orders by the backend on each load while the bracket is a draft.
export type StaffPassEntrantsOut = ApiSchema<'StaffPassEntrantsOut'>;
export type StaffPassEntrantAdd = ApiSchema<'StaffPassEntrantAdd'>;
export type StaffPassEntrantChange = ApiSchema<'StaffPassEntrantChange'>;

export type StaffPassEventOut = ApiSchema<'StaffPassEventOut'>;

export type StaffPlayoffStandingsRow = ApiSchema<'StaffPlayoffStandingsRow'>;
export type StaffPlayoffGroup = ApiSchema<'StaffPlayoffGroup'>;
export type StaffPlayoffTie = ApiSchema<'StaffPlayoffTie'>;
export type StaffPlayoffRematch = ApiSchema<'StaffPlayoffRematch'>;
export type StaffPlayoffPreviewOut = ApiSchema<'StaffPlayoffPreviewOut'>;
export type StaffPlayoffCheckOut = ApiSchema<'StaffPlayoffCheckOut'>;
export type StaffPlayoffBuild = ApiSchema<'StaffPlayoffBuild'>;

// GET /brackets/{id}'s EventOut, as the playoff build and reset return it. Only the fields checked on the way in.
type StaffPlayoffEntrant = Pick<ApiSchema<'EntrantOut'>, 'id' | 'name'>;
export type StaffPlayoffEventOut = Pick<
    ApiSchema<'EventOut'>,
    | 'id'
    | 'name'
    | 'format'
    | 'formatLabel'
    | 'formatMinEntrants'
    | 'bestOf'
    | 'finalBestOf'
    | 'groupCount'
    | 'groupBestOf'
    | 'canManage'
    | 'listedLan'
    | 'bracket'
> & { entrants: StaffPlayoffEntrant[] };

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

// Checks without narrowing: narrowing to a generated type would hide the fields still to check.
const hasEventHeader = (value: Record<string, unknown>) =>
    isString(value.id) && isString(value.name) && isString(value.date) && isString(value.path);

const isPassEventHeader = (value: unknown): value is StaffPassEventHeader => isObject(value) && hasEventHeader(value);

const isPassEventSummary = (value: unknown): value is StaffPassEventSummary =>
    isObject(value) &&
    hasEventHeader(value) &&
    isNumber(value.tier_count) &&
    isNumber(value.total_paid) &&
    isNumberOrNull(value.total_capacity) &&
    isBoolean(value.sold_out);

const isPassEventsOut = (value: unknown): value is StaffPassEventsOut =>
    isObject(value) && isString(value.generated_at) && isArrayOf(isPassEventSummary)(value.events);

const hasPassCounts = (value: Record<string, unknown>) => isNumber(value.paid) && isNumber(value.held);

const isPassTier = (value: unknown): value is StaffPassTier =>
    isObject(value) &&
    hasPassCounts(value) &&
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
    isObject(value) &&
    hasPassCounts(value) &&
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

const checked = <T, Value>(isExpected: Guard<T>, what: string, value: Value): Value & T => {
    if (!isExpected(value)) throw new Error(`The backend sent ${what} in an unexpected shape.`);
    return value;
};

export const getStaffPassEvents = () =>
    apiClient
        .get<ApiResponse<'/admin/passes/events', 'get'>>('/admin/passes/events')
        .then((response) => checked(isPassEventsOut, 'the pass events', response.data));

export const getStaffPassEvent = (eventId: string, status: PassOrderStatus) =>
    apiClient
        .get<ApiResponse<'/admin/passes/events/{event_id}', 'get'>>(
            `/admin/passes/events/${encodeURIComponent(eventId)}`,
            { params: { status } },
        )
        .then((response) => checked(isPassEventOut, 'a pass page', response.data));

export const createStaffPassBracket = (eventId: string, settings: StaffPassBracketCreate) =>
    apiClient
        .post<ApiResponse<'/admin/passes/events/{event_id}/bracket', 'post'>>(
            `/admin/passes/events/${encodeURIComponent(eventId)}/bracket`,
            settings,
        )
        .then((response) => checked(isPassBracket, 'the new bracket', response.data));

const entrantsUrl = (eventId: string) => `/admin/passes/events/${encodeURIComponent(eventId)}/bracket/entrants`;

export const getStaffPassEntrants = (eventId: string) =>
    apiClient
        .get<ApiResponse<'/admin/passes/events/{event_id}/bracket/entrants', 'get'>>(entrantsUrl(eventId))
        .then((response) => checked(isPassEntrantsOut, 'the entrants', response.data));

export const addStaffPassEntrant = (eventId: string, entrant: StaffPassEntrantAdd) =>
    apiClient
        .post<ApiResponse<'/admin/passes/events/{event_id}/bracket/entrants', 'post'>>(entrantsUrl(eventId), entrant)
        .then((response) => checked(isPassEntrantsOut, 'the entrants', response.data));

export const changeStaffPassEntrant = (eventId: string, entrantId: string, change: StaffPassEntrantChange) =>
    apiClient
        .patch<ApiResponse<'/admin/passes/events/{event_id}/bracket/entrants/{entrant_id}', 'patch'>>(
            `${entrantsUrl(eventId)}/${encodeURIComponent(entrantId)}`,
            change,
        )
        .then((response) => checked(isPassEntrantsOut, 'the entrants', response.data));

export const removeStaffPassEntrant = (eventId: string, entrantId: string) =>
    apiClient
        .delete<ApiResponse<'/admin/passes/events/{event_id}/bracket/entrants/{entrant_id}', 'delete'>>(
            `${entrantsUrl(eventId)}/${encodeURIComponent(entrantId)}`,
        )
        .then((response) => checked(isPassEntrantsOut, 'the entrants', response.data));

export const getBracketFormats = () =>
    apiClient
        .get<ApiResponse<'/admin/passes/bracket-formats', 'get'>>('/admin/passes/bracket-formats')
        .then((response) => checked(isBracketFormats, 'the bracket formats', response.data).formats);

const isMatchState = (value: unknown): value is { state: string } => isObject(value) && isString(value.state);

// Only what the staff pass page reads of the public bracket (GET /brackets/:id): its matches' states. The schema
// leaves matches free-form until home-repository#129, so this narrows them.
const isBracketMatches = (
    value: unknown,
): value is { bracket: { matches: Record<string, { state: string }> } | null } =>
    isObject(value) &&
    (value.bracket === null || (isObject(value.bracket) && isRecordOf(isMatchState)(value.bracket.matches)));

// Whether any match of a listed LAN's bracket has a result, which stops staff unpublishing it.
export const staffPassBracketHasResults = (publicId: string) =>
    apiClient
        .get<ApiResponse<'/brackets/{event_id}', 'get'>>(`/brackets/${encodeURIComponent(publicId)}`)
        .then((response) => {
            const { bracket } = checked(isBracketMatches, 'the bracket', response.data);
            return bracket !== null && Object.values(bracket.matches).some((match) => match.state === 'complete');
        });

// Throws a published bracket away and puts it back to seeding. The backend refuses once a match has a result.
export const unpublishStaffPassBracket = (publicId: string) =>
    apiClient
        .delete<ApiResponse<'/admin/events/{event_id}/bracket', 'delete'>>(
            `/admin/events/${encodeURIComponent(publicId)}/bracket`,
        )
        .then(() => undefined);

// The proposed playoff seeding of a listed LAN's Groups + Double Elimination bracket, from its final group standings.
// The backend refuses (409) while any group match has no result.
export const getStaffPlayoffPreview = (publicId: string) =>
    apiClient
        .get<ApiResponse<'/admin/events/{event_id}/bracket/playoff', 'get'>>(
            `/admin/events/${encodeURIComponent(publicId)}/bracket/playoff`,
        )
        .then((response) => checked(isPlayoffPreview, 'the playoff preview', response.data));

// The winners round 1 group rematches a seeding staff are settling leads to, without building it. The backend refuses
// as it does the build (409, and 422 for seeds that differ from its proposal outside the flagged ties).
export const checkStaffPlayoff = (publicId: string, body: StaffPlayoffBuild) =>
    apiClient
        .post<ApiResponse<'/admin/events/{event_id}/bracket/playoff/check', 'post'>>(
            `/admin/events/${encodeURIComponent(publicId)}/bracket/playoff/check`,
            body,
        )
        .then((response) => checked(isPlayoffCheck, 'the playoff check', response.data));

const isPlayoffState = (value: unknown): value is ApiSchema<'PlayoffStateOut'> =>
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

const isEventEntrant = (value: unknown): value is StaffPlayoffEntrant =>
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
        .post<ApiResponse<'/admin/events/{event_id}/bracket/playoff', 'post'>>(
            `/admin/events/${encodeURIComponent(publicId)}/bracket/playoff`,
            body,
        )
        .then((response) => checked(isPlayoffEvent, 'the event', response.data));

// Resets the playoff bracket (deletes its seeding and matches) so group results can change, and returns the event. The
// backend refuses (409) once a playoff match has a result.
export const resetStaffPlayoff = (publicId: string) =>
    apiClient
        .delete<ApiResponse<'/admin/events/{event_id}/bracket/playoff', 'delete'>>(
            `/admin/events/${encodeURIComponent(publicId)}/bracket/playoff`,
        )
        .then((response) => checked(isPlayoffEvent, 'the event', response.data));
