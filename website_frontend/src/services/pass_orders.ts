import apiClient from './apiClient';

// Mirror the backend's pass order schemas (app/schemas/pass_orders.py), which are the contract.
export interface PassOrderSubmissionOut {
    pass_order_id: string;
}

export interface PassOrderPaymentIntentOut {
    client_secret: string;
    total_snapshot_cents: number;
}

export const getEventPasses = ({ path }: { path: string }) =>
    apiClient.get(`/pass-orders/event/${encodeURIComponent(path)}/passes`).then((res) => res.data);

export const submitPassOrder = (payload: object) =>
    apiClient
        .post<PassOrderSubmissionOut>(`/pass-orders/event-form-submission`, payload)
        .then((res) => res.data);

export const createPaymentIntent = ({ pass_order_id }: { pass_order_id: string }) =>
    apiClient
        .post<PassOrderPaymentIntentOut>(`/pass-orders/${pass_order_id}/payment-intent`)
        .then((res) => res.data);

export const getPassOrderReceipt = ({ pass_order_id }: { pass_order_id: string }) =>
    apiClient.get(`/pass-orders/${pass_order_id}/receipt`).then((res) => res.data);
