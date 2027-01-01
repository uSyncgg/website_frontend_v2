import type { ApiResponse, ApiSchema } from 'types/api';
import apiClient from './apiClient';

/** A place found for an address. Its `reference` is what picking it sends back. */
export type AddressMatch = ApiSchema<'AddressMatchOut'>;

export const searchAddresses = (address: string): Promise<AddressMatch[]> => {
    const body: ApiSchema<'AddressSearchIn'> = { address };
    return apiClient
        .post<ApiResponse<'/addresses/search', 'post'>>('/addresses/search', body)
        .then((res) => res.data.matches);
};

/** A published event's address as its host typed it, and the match they picked. Each is null if it has none. */
export type EventAddress = ApiSchema<'EventAddressOut'>;

const eventAddressUrl = (eventId: string) => `/events/${encodeURIComponent(eventId)}/address`;

/** Only for who manages the event. */
export const getEventAddress = (eventId: string): Promise<EventAddress> =>
    apiClient.get<ApiResponse<'/events/{event_id}/address', 'get'>>(eventAddressUrl(eventId)).then((res) => res.data);

/** Moves a published event to the match picked for its new address, at the same local time. */
export const changeEventAddress = (eventId: string, pick: ApiSchema<'AddressPickIn'>): Promise<EventAddress> =>
    apiClient
        .put<ApiResponse<'/events/{event_id}/address', 'put'>>(eventAddressUrl(eventId), pick)
        .then((res) => res.data);
