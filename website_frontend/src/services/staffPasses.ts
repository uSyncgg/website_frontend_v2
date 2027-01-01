import apiClient from './apiClient';
import type { ApiResponse, ApiSchema } from 'types/api';
import {
    checked,
    isArrayOf,
    isBoolean,
    isNumber,
    isNumberOrNull,
    isObject,
    isRecordOf,
    isString,
    isStringOrNull,
} from 'utils/responseGuards';
import {
    isBracketStatus,
    isLanEntrant,
    isMatchState,
    isPossibleDuplicate,
    type EntrantRequests,
    type LanEntrants,
} from './lanBrackets';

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

// The bracket of the listed LAN's main event, on a hidden hosted event.
export type StaffPassBracket = ApiSchema<'StaffPassBracket'>;
export type StaffPassBracketCreate = ApiSchema<'StaffPassBracketCreate'>;

// A format from /admin/passes/bracket-formats: hosted event creation's formats plus the listed-only ones. Only the
// fields the bracket form reads, which are the ones checked on the way in.
export type BracketFormatOption = Pick<ApiSchema<'StaffPassBracketFormat'>, 'key' | 'label' | 'hasFinal'>;

export type StaffPassEntrant = ApiSchema<'StaffPassEntrant'>;
// The entrant list, reconciled with the paid pass orders by the backend on each load while the bracket is a draft.
export type StaffPassEntrantsOut = ApiSchema<'StaffPassEntrantsOut'>;

export type StaffPassEventOut = ApiSchema<'StaffPassEventOut'>;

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

const isPassEntrant = (value: unknown): value is StaffPassEntrant =>
    isObject(value) && isLanEntrant(value) && 'pass_order_id' in value && isStringOrNull(value.pass_order_id);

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

const readEntrants = (response: { data: unknown }): LanEntrants => {
    const { bracket, ...list } = checked(isPassEntrantsOut, 'the entrants', response.data);
    return { ...list, status: bracket.status };
};

/** The staff pass page's own routes for its bracket's entrants. */
export const staffPassEntrantRequests = (eventId: string): EntrantRequests => {
    const url = `/admin/passes/events/${encodeURIComponent(eventId)}/bracket/entrants`;
    const entrantUrl = (entrantId: string) => `${url}/${encodeURIComponent(entrantId)}`;
    return {
        load: () =>
            apiClient
                .get<ApiResponse<'/admin/passes/events/{event_id}/bracket/entrants', 'get'>>(url)
                .then(readEntrants),
        add: (entrant) =>
            apiClient
                .post<ApiResponse<'/admin/passes/events/{event_id}/bracket/entrants', 'post'>>(url, entrant)
                .then(readEntrants),
        change: (entrantId, change) =>
            apiClient
                .patch<ApiResponse<'/admin/passes/events/{event_id}/bracket/entrants/{entrant_id}', 'patch'>>(
                    entrantUrl(entrantId),
                    change,
                )
                .then(readEntrants),
        remove: (entrantId) =>
            apiClient
                .delete<ApiResponse<'/admin/passes/events/{event_id}/bracket/entrants/{entrant_id}', 'delete'>>(
                    entrantUrl(entrantId),
                )
                .then(readEntrants),
    };
};

export const getBracketFormats = () =>
    apiClient
        .get<ApiResponse<'/admin/passes/bracket-formats', 'get'>>('/admin/passes/bracket-formats')
        .then((response) => checked(isBracketFormats, 'the bracket formats', response.data).formats);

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
