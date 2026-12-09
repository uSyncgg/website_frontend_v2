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

export interface StaffPassEventOut {
    generated_at: string;
    event: StaffPassEventHeader;
    pass_tiers: StaffPassTier[];
    shared_pass_capacities: StaffSharedPassCapacity[];
    pass_orders: StaffPassOrder[];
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

const isPassEventOut = (value: unknown): value is StaffPassEventOut =>
    isObject(value) &&
    isString(value.generated_at) &&
    isPassEventHeader(value.event) &&
    isArrayOf(isPassTier)(value.pass_tiers) &&
    isArrayOf(isSharedPassCapacity)(value.shared_pass_capacities) &&
    isArrayOf(isPassOrder)(value.pass_orders);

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
