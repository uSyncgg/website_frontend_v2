import type { ApiResponse, ApiSchema } from 'types/api';
import apiClient from './apiClient';

// uSync staff reviewing Event Claims. Hosts file them through eventClaims.ts.

export type ClaimsOnListing = ApiSchema<'ClaimsOnListingOut'>;
export type ClaimToReview = ApiSchema<'EventClaimToReviewOut'>;
export type ClaimList = 'waiting' | 'reviewed';

const claimUrl = (claimId: string) => `/admin/event-claims/${encodeURIComponent(claimId)}`;

export const getClaimsToReview = (list: ClaimList, cursor: string | null) =>
    apiClient
        .get<ApiResponse<'/admin/event-claims', 'get'>>('/admin/event-claims', {
            params: { list, ...(cursor && { cursor }) },
        })
        .then((response) => response.data);

/** A link that opens the picture for anyone who has it, for a few minutes. */
export const getClaimProofUrl = (claimId: string) =>
    apiClient
        .get<ApiResponse<'/admin/event-claims/{claim_id}/proof', 'get'>>(`${claimUrl(claimId)}/proof`)
        .then((response) => response.data.url);

/** The host is sent `reason`. */
export const rejectClaim = (claimId: string, reason: string) =>
    apiClient.post(`${claimUrl(claimId)}/reject`, { reasonForHost: reason.trim() });

/** `staffNote` is only ever shown to uSync staff. */
export const approveClaim = (claimId: string, staffNote: string) =>
    apiClient.post(`${claimUrl(claimId)}/approve`, { staffNote: staffNote.trim() || null });
