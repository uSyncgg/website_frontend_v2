import apiClient from './apiClient';

// These types mirror the backend's pass order schemas (app/schemas/pass_orders.py), which are the contract and
// describe each field. Ids are UUID strings. Form fields, players and custom answers are free-form on the backend
// (dict[str, Any]), so their values are unknown here.

export interface EventPassesOut {
    id: string;
    tier_name: string;
    price_cents: number;
    is_active: boolean;
    capacity: number | null;
    sold_count: number;
    pool_id: string | null;
    pool_capacity: number | null;
    pool_sold_count: number | null;
    requires_team: boolean;
    form_fields: Record<string, unknown>[];
    player_fields: Record<string, unknown>[];
    team_size: number;
}

// EventSubmissionIn.
export interface PassOrderSubmissionIn {
    pass_tier_id: string;
    team_name: string | null;
    contact_username: string | null;
    contact_email: string;
    player_info: Record<string, unknown>[];
    custom_fields: Record<string, unknown>;
    org_twitter: string | null;
}

// EventSubmissionOut.
export interface PassOrderSubmissionOut {
    pass_order_id: string;
    status: string;
    total_snapshot_cents: number;
}

// PaymentIntentOut.
export interface PassOrderPaymentIntentOut {
    client_secret: string;
    total_snapshot_cents: number;
}

// ReceiptOut.
export interface PassOrderReceiptOut {
    payment_status: string;
    price_snapshot_cents: number;
    fee_snapshot_cents: number;
    total_snapshot_cents: number;
    team_name: string | null;
    contact_username: string | null;
    contact_email: string;
    player_info: Record<string, unknown>[];
    custom_fields: Record<string, unknown>;
    org_twitter: string | null;
    event_path: string | null;
}

export const getEventPasses = ({ path }: { path: string }) =>
    apiClient.get<EventPassesOut[]>(`/pass-orders/event/${encodeURIComponent(path)}/passes`).then((res) => res.data);

export const submitPassOrder = (payload: PassOrderSubmissionIn) =>
    apiClient.post<PassOrderSubmissionOut>(`/pass-orders/event-form-submission`, payload).then((res) => res.data);

export const createPaymentIntent = ({ pass_order_id }: { pass_order_id: string }) =>
    apiClient.post<PassOrderPaymentIntentOut>(`/pass-orders/${pass_order_id}/payment-intent`).then((res) => res.data);

export const getPassOrderReceipt = ({ pass_order_id }: { pass_order_id: string }) =>
    apiClient.get<PassOrderReceiptOut>(`/pass-orders/${pass_order_id}/receipt`).then((res) => res.data);
