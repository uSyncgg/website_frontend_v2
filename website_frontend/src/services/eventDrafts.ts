import type { ApiResponse, ApiSchema } from 'types/api';
import apiClient from './apiClient';

export type DraftEvent = ApiSchema<'EventDraftOut'>;
/** What a save takes. A null clears its field, and one left out keeps what's saved. */
export type DraftFields = ApiSchema<'EventDraftForm'>;
export type SavedDraftFields = ApiSchema<'SavedDraftFields'>;

const draftUrl = (draftId: string) => `/event-drafts/${encodeURIComponent(draftId)}`;

export const startEventDraft = (fields: DraftFields) =>
    apiClient.post<ApiResponse<'/event-drafts', 'post'>>('/event-drafts', fields).then((res) => res.data);

export const getEventDraft = (draftId: string) =>
    apiClient.get<ApiResponse<'/event-drafts/{draft_id}', 'get'>>(draftUrl(draftId)).then((res) => res.data);

export const saveEventDraft = (draftId: string, changes: DraftFields) =>
    apiClient
        .patch<ApiResponse<'/event-drafts/{draft_id}', 'patch'>>(draftUrl(draftId), changes)
        .then((res) => res.data);

/** The account's Draft Events, newest edit first. */
export const listEventDrafts = () =>
    apiClient.get<ApiResponse<'/event-drafts', 'get'>>('/event-drafts').then((res) => res.data);

export const deleteEventDraft = async (draftId: string): Promise<void> => {
    await apiClient.delete(draftUrl(draftId));
};
