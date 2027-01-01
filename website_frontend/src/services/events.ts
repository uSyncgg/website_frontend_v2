import apiClient from './apiClient';
import type { EventImage } from './eventDrafts';
import type { ApiQuery, ApiResponse, ApiSchema } from 'types/api';
import { imagePayload } from 'utils/imageUpload';

export const getLeagueEvents = ({ game }: { game: string }) =>
    apiClient
        .get<ApiResponse<'/events/leagues/{game}', 'get'>>(`/events/leagues/${encodeURIComponent(game)}`)
        .then((res) => res.data);

export const getLanEvents = ({ game }: { game: string }) =>
    apiClient
        .get<ApiResponse<'/events/lans/{game}', 'get'>>(`/events/lans/${encodeURIComponent(game)}`)
        .then((res) => res.data);

export const getAllLans = () =>
    apiClient.get<ApiResponse<'/events/all_lans', 'get'>>('/events/all_lans').then((res) => res.data);

export const getWagerEvents = ({ game }: { game: string }) =>
    apiClient
        .get<ApiResponse<'/events/wagers/{game}', 'get'>>(`/events/wagers/${encodeURIComponent(game)}`)
        .then((res) => res.data);

export const getXpEvents = ({ game }: { game: string }) =>
    apiClient
        .get<ApiResponse<'/events/head-to-head/{game}', 'get'>>(`/events/head-to-head/${encodeURIComponent(game)}`)
        .then((res) => res.data);

export const getLeagueChildren = ({ game, parent }: { game: string; parent: string }) =>
    apiClient
        .get<ApiResponse<'/events/leagues/{game}/{parent}/children', 'get'>>(
            `/events/leagues/${encodeURIComponent(game)}/${encodeURIComponent(parent)}/children`,
        )
        .then((res) => res.data);

export const getEventByPath = ({ event_type, game, path }: { event_type: string; game: string; path: string }) =>
    apiClient
        .get<ApiResponse<'/events/{event_type}/{game}/{path}', 'get'>>(
            `/events/${encodeURIComponent(event_type)}/${encodeURIComponent(game)}/${encodeURIComponent(path)}`,
        )
        .then((res) => res.data);

export const getLanInformation = ({ path }: { path: string }) =>
    apiClient
        .get<ApiResponse<'/events/lans/{path}/information', 'get'>>(
            `/events/lans/${encodeURIComponent(path)}/information`,
        )
        .then((res) => res.data);

export const getLeagueInformation = ({ game, path }: { game: string; path: string }) =>
    apiClient
        .get<ApiResponse<'/events/leagues/{game}/{path}/information', 'get'>>(
            `/events/leagues/${encodeURIComponent(game)}/${encodeURIComponent(path)}/information`,
        )
        .then((res) => res.data);

export const getTournamentInformation = ({ path }: { path: string }) =>
    apiClient
        .get<ApiResponse<'/events/tournaments/{path}/information', 'get'>>(
            `/events/tournaments/${encodeURIComponent(path)}/information`,
        )
        .then((res) => res.data);

export const getListedTournaments = ({ game }: { game: string }) =>
    apiClient
        .get<ApiResponse<'/events/listed/tournaments/{game}', 'get'>>(
            `/events/listed/tournaments/${encodeURIComponent(game)}`,
        )
        .then((res) => res.data);

export const getVerifiedEvents = ({ game }: { game: string }) =>
    apiClient
        .get<ApiResponse<'/events/{game}/verified', 'get'>>(`/events/${encodeURIComponent(game)}/verified`)
        .then((res) => res.data);

export const getVerifiedEventsByType = ({ event_type }: { event_type: string }) =>
    apiClient
        .get<ApiResponse<'/events/{event_type}/verified/event/type', 'get'>>(
            `/events/${encodeURIComponent(event_type)}/verified/event/type`,
        )
        .then((res) => res.data);

type OwnListedQuery = ApiQuery<'/events/listed', 'get'>;
export type ListedGroup = NonNullable<OwnListedQuery['only']>;

// The signed-in account's own, a page at a time. "finished" is the Completed and Cancelled ones.
export const getOwnListedEvents = (only: ListedGroup, cursor: string | null) => {
    const params: OwnListedQuery = cursor ? { only, cursor } : { only };
    return apiClient.get<ApiResponse<'/events/listed', 'get'>>('/events/listed', { params }).then((res) => res.data);
};

// A host profile's hosted and listed events together, a page at a time. Public.
export const getProfileEvents = (publicId: string, cursor: string | null) => {
    const params: ApiQuery<'/events/by-host/{public_id}', 'get'> = cursor ? { cursor } : {};
    return apiClient
        .get<ApiResponse<'/events/by-host/{public_id}', 'get'>>(`/events/by-host/${encodeURIComponent(publicId)}`, {
            params,
        })
        .then((res) => res.data);
};

const eventUrl = (eventId: string, rest = '') => `/events/${encodeURIComponent(eventId)}${rest}`;

export const cancelListedEvent = (eventId: string) =>
    apiClient
        .post<ApiResponse<'/events/{event_id}/cancel', 'post'>>(eventUrl(eventId, '/cancel'))
        .then((res) => res.data);

export const deleteListedEvent = (eventId: string) =>
    apiClient.delete<ApiResponse<'/events/{event_id}', 'delete'>>(eventUrl(eventId)).then((res) => res.data);

/** What a save takes. A null empties its field, and one left out stays as it is. */
export type ListingChanges = ApiSchema<'ListingEditForm'>;
/** A listed event as it is now, for its owner to change. */
export type ListingToEdit = ApiSchema<'OwnListingToEditOut'>;

export const getListingToEdit = (eventId: string) =>
    apiClient
        .get<ApiResponse<'/events/{event_id}/listing', 'get'>>(eventUrl(eventId, '/listing'))
        .then((res) => res.data);

export const saveListing = (eventId: string, changes: ListingChanges) =>
    apiClient.patch<ApiResponse<'/events/{event_id}', 'patch'>>(eventUrl(eventId), changes).then((res) => res.data);

/** What the form that converts a listed event starts with. The prize is the advertised one, which the form can't take. */
export type ConversionStart = ApiSchema<'ConversionStartOut'>;
export type ConversionForm = ApiSchema<'ConversionForm'>;
export type ConvertedEvent = ApiSchema<'ConvertedEventOut'>;

/** Refused with the reason if the event can't be converted. */
export const getConversionStart = (eventId: string) =>
    apiClient
        .get<ApiResponse<'/events/{event_id}/conversion', 'get'>>(eventUrl(eventId, '/conversion'))
        .then((res) => res.data);

/** Turns a listed event into a hosted one for good, and opens its registration. */
export const convertListedEvent = (eventId: string, form: ConversionForm) =>
    apiClient
        .post<ApiResponse<'/events/{event_id}/convert', 'post'>>(eventUrl(eventId, '/convert'), form)
        .then((res) => res.data);

const eventImageUrl = (eventId: string, image: EventImage) => eventUrl(eventId, `/images/${image}`);

/** `eventId` is a published event's own id, or its bracket's. */
export const uploadEventImage = (eventId: string, image: EventImage, file: File) =>
    apiClient
        .put<ApiResponse<'/events/{event_id}/images/{image}', 'put'>>(eventImageUrl(eventId, image), imagePayload(file))
        .then((res) => res.data);

/** `eventId` as in uploadEventImage. */
export const removeEventImage = (eventId: string, image: EventImage) =>
    apiClient
        .delete<ApiResponse<'/events/{event_id}/images/{image}', 'delete'>>(eventImageUrl(eventId, image))
        .then((res) => res.data);
