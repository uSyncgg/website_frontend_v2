import type { ApiResponse, ApiSchema } from 'types/api';
import apiClient from './apiClient';

// uSync staff reviewing Event Claims. Hosts file them through eventClaims.ts.

export type ClaimsOnListing = ApiSchema<'ClaimsOnListingOut'>;
export type ClaimToReview = ApiSchema<'EventClaimToReviewOut'>;
export type ClaimedDivision = ApiSchema<'ClaimedDivisionOut'>;
/** Together, every division the claim was shown with that has no owner. */
export type PickedDivisions = ApiSchema<'PickedDivisionsIn'>;
export type ClaimList = 'waiting' | 'reviewed';

const claimUrl = (claimId: string) => `/admin/event-claims/${encodeURIComponent(claimId)}`;

/** `listingId` leaves only the claims on that listing. */
export const getClaimsToReview = (list: ClaimList, listingId: string | null, cursor: string | null) =>
    apiClient
        .get<ApiResponse<'/admin/event-claims', 'get'>>('/admin/event-claims', {
            params: { list, ...(listingId && { listing: listingId }), ...(cursor && { cursor }) },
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

/** `staffNote` is only ever shown to uSync staff. `divisions` is null for a claim that has none to pick. */
export const approveClaim = (claimId: string, staffNote: string, divisions: PickedDivisions | null) =>
    apiClient.post(`${claimUrl(claimId)}/approve`, {
        staffNote: staffNote.trim() || null,
        ...(divisions && { divisions }),
    });
