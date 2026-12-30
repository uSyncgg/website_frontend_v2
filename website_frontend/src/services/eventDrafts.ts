import type { ApiResponse, ApiSchema } from 'types/api';
import apiClient from './apiClient';

export type DraftEvent = ApiSchema<'EventDraftOut'>;
/** What a save takes. A null clears its field, and one left out keeps what's saved. */
export type DraftFields = ApiSchema<'EventDraftForm'>;
export type SavedDraftFields = ApiSchema<'SavedDraftFields'>;
export type DraftProblems = ApiSchema<'DraftProblemsOut'>;
export type PublishedDraft = ApiSchema<'PublishedDraftOut'>;

const draftUrl = (draftId: string) => `/event-drafts/${encodeURIComponent(draftId)}`;

export const startEventDraft = (fields: DraftFields) =>
    apiClient.post<ApiResponse<'/event-drafts', 'post'>>('/event-drafts', fields).then((res) => res.data);

export const getEventDraft = (draftId: string) =>
    apiClient.get<ApiResponse<'/event-drafts/{draft_id}', 'get'>>(draftUrl(draftId)).then((res) => res.data);

export const saveEventDraft = (draftId: string, changes: DraftFields) =>
    apiClient
        .patch<ApiResponse<'/event-drafts/{draft_id}', 'patch'>>(draftUrl(draftId), changes)
        .then((res) => res.data);

/** Saves an address with the match picked for it. The API may move the start, to keep its local time. */
export const pickDraftAddress = (draftId: string, pick: ApiSchema<'AddressPickIn'>) =>
    apiClient
        .put<ApiResponse<'/event-drafts/{draft_id}/address', 'put'>>(`${draftUrl(draftId)}/address`, pick)
        .then((res) => res.data);

/** What would stop the saved Draft Event from being published. Changes nothing. */
export const checkEventDraft = (draftId: string) =>
    apiClient
        .get<ApiResponse<'/event-drafts/{draft_id}/problems', 'get'>>(`${draftUrl(draftId)}/problems`)
        .then((res) => res.data);

export const publishEventDraft = (draftId: string) =>
    apiClient
        .post<ApiResponse<'/event-drafts/{draft_id}/publish', 'post'>>(`${draftUrl(draftId)}/publish`)
        .then((res) => res.data);

/** The account's Draft Events, newest edit first. */
export const listEventDrafts = () =>
    apiClient.get<ApiResponse<'/event-drafts', 'get'>>('/event-drafts').then((res) => res.data);

export const deleteEventDraft = async (draftId: string): Promise<void> => {
    await apiClient.delete(draftUrl(draftId));
};
