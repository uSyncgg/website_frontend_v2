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
