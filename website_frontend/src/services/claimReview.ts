import type { ApiResponse, ApiSchema } from 'types/api';
import apiClient from './apiClient';

// uSync staff reviewing Event Claims. Hosts file them through eventClaims.ts.

export type ClaimsOnListing = ApiSchema<'ClaimsOnListingOut'>;
export type ClaimToReview = ApiSchema<'EventClaimToReviewOut'>;
export type ClaimedDivision = ApiSchema<'ClaimedDivisionOut'>;
/** Together, every division the claim was shown with that can be picked. */
export type PickedDivisions = ApiSchema<'PickedDivisionsIn'>;
/** A listing as it is now. */
export type ListingToTakeBack = ApiSchema<'ListingToTakeBackOut'>;
export type ClaimToUndo = ApiSchema<'ClaimToUndoOut'>;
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
    apiClient.post<ApiResponse<'/admin/event-claims/{claim_id}/reject', 'post'>>(`${claimUrl(claimId)}/reject`, {
        reasonForHost: reason.trim(),
    } satisfies ApiSchema<'ClaimRejectionIn'>);

/** `staffNote` is only ever shown to uSync staff. `divisions` is null for a claim that has none to pick. */
export const approveClaim = (claimId: string, staffNote: string, divisions: PickedDivisions | null) =>
    apiClient.post<ApiResponse<'/admin/event-claims/{claim_id}/approve', 'post'>>(`${claimUrl(claimId)}/approve`, {
        staffNote: staffNote.trim() || null,
        ...(divisions && { divisions }),
    } satisfies ApiSchema<'ClaimApprovalIn'>);

/**
 * What undoing an approval would take back, or the rest of it if it was undone before. Refused, with the reason, if it
 * can't be undone.
 */
export const getClaimToUndo = (claimId: string) =>
    apiClient
        .get<ApiResponse<'/admin/event-claims/{claim_id}/undo', 'get'>>(`${claimUrl(claimId)}/undo`)
        .then((response) => response.data);

/** The host is sent `reason`. `divisions` is null for a claim that has none to pick. */
export const undoClaim = (claimId: string, reason: string, divisions: PickedDivisions | null) =>
    apiClient.post<ApiResponse<'/admin/event-claims/{claim_id}/undo', 'post'>>(`${claimUrl(claimId)}/undo`, {
        reasonForHost: reason.trim(),
        ...(divisions && { divisions }),
    } satisfies ApiSchema<'ClaimUndoIn'>);
