import apiClient from './apiClient';

// Staff Pass View: listed LANs that sell passes through uSync's checkout. Read-only, uSync Staff only.
// These types mirror the backend's Pydantic schemas (app/schemas/staff_passes.py), which are the contract.

export interface StaffPassEventHeader {
    id: string;
    name: string;
    // Free text as the listing stores it; listed LANs have no real date column.
    date: string;
    // With its leading slash, e.g. "/basai-crown-series". The public pass page is /passes{path}.
    path: string;
}

export interface StaffPassEventSummary extends StaffPassEventHeader {
    tier_count: number;
    // Paid pass orders on every pass tier, inactive ones included.
    total_paid: number;
    // Each shared pass capacity once, plus each active pass tier outside one. Null if any of those is unlimited.
    total_capacity: number | null;
    // Every active pass tier has nothing remaining, counting its shared pass capacity.
    sold_out: boolean;
}

export interface StaffPassEventsOut {
    generated_at: string;
    events: StaffPassEventSummary[];
}

// The pass order statuses the pass page filters by, mirroring the backend's RegistrationStatus.
// Charged-back pass orders are stored as refunded.
export const PASS_ORDER_STATUSES = ['paid', 'pending', 'payment_failed', 'canceled', 'expired', 'refunded'] as const;
export type PassOrderStatus = (typeof PASS_ORDER_STATUSES)[number];

// Counted from pass orders, never from the stored sold counters (those include expired holds).
export interface StaffPassCounts {
    paid: number;
    // Unpaid pass orders still inside their 30-minute pass hold.
    held: number;
}

export interface StaffPassTier extends StaffPassCounts {
    id: string;
    name: string;
    price_cents: number;
    team_size: number;
    is_active: boolean;
    // Null means unlimited.
    capacity: number | null;
    // The lower of capacity - paid - held and its shared pass capacity's remaining. Null means unlimited.
    remaining: number | null;
    // True when the shared pass capacity, not the tier's own capacity, sets remaining.
    limited_by_shared_capacity: boolean;
    shared_pass_capacity_id: string | null;
    // By key, only for fields the host labelled.
    custom_field_labels: Record<string, string>;
    player_field_labels: Record<string, string>;
}

export interface StaffSharedPassCapacity extends StaffPassCounts {
    id: string;
    name: string;
    capacity: number;
    remaining: number;
}

// By question key. A checkbox's answer is a boolean.
export type PassAnswers = Record<string, string | boolean>;
// As the buyer sent it: usually "gamertag" (text) and "socials" (answers by social key), but unchecked.
export type PassPlayer = Record<string, string | PassAnswers>;

export interface StaffPassOrder {
    id: string;
    pass_tier_id: string;
    pass_tier: string;
    // Null when the pass tier doesn't need a team; show contact_username instead.
    team_name: string | null;
    contact_username: string | null;
    contact_email: string;
    org_twitter: string | null;
    players: PassPlayer[];
    custom_field_answers: PassAnswers;
    // Null until paid. Refunded pass orders keep theirs.
    paid_at: string | null;
    price_cents: number;
    platform_fee_cents: number;
    total_cents: number;
    status: string;
    stripe_payment_intent_id: string | null;
}

export interface StaffPassEventOut {
    generated_at: string;
    event: StaffPassEventHeader;
    pass_tiers: StaffPassTier[];
    shared_pass_capacities: StaffSharedPassCapacity[];
    // Newest paid first.
    pass_orders: StaffPassOrder[];
}

export const getStaffPassEvents = () =>
    apiClient.get<StaffPassEventsOut>('/admin/passes/events').then((response) => response.data);

export const getStaffPassEvent = (eventId: string, status: PassOrderStatus) =>
    apiClient
        .get<StaffPassEventOut>(`/admin/passes/events/${encodeURIComponent(eventId)}`, { params: { status } })
        .then((response) => response.data);
