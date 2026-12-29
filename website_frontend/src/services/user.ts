import apiClient from './apiClient';
import type { ApiResponse, ApiSchema } from 'types/api';
import type { ProfileType } from 'utils/profiles';

type Token = string | null | undefined;

// The API schema doesn't have this route, so it's written by hand from what the profile page reads.
export type ProfileEvent = {
    kind: 'lan' | 'league' | 'wager' | 'h2h';
    name: string;
    game: string;
    path: string;
    date?: string | null;
    location?: string | null;
    verified: boolean;
};

// Every /users/me call needs the logged-in user's Bearer token.
const authHeader = (token: Token) => ({ headers: { Authorization: `Bearer ${token}` } });

// An account has up to one profile of each type (player, host, venue). Each profile has its
// own username, picture and bio, and `type` is how the /me/profiles/{type} routes pick one.

// `payload` is a FormData: `data` (JSON: { default_profile, profiles: [...] }) plus a
// `profile_picture_<type>` file for each profile whose `picture` is "upload".
export const submitSignUpForm = (payload: FormData, token: Token) =>
    apiClient
        .post<ApiResponse<'/users/register', 'post'>>(`/users/register`, payload, authHeader(token))
        .then((res) => res.data);

// Usernames only have to be unique within a profile type. Resolves when the name is free;
// rejects with a 409 when it's taken or a 422 when it breaks the rules.
export const checkUsername = (username: string, type: ProfileType) =>
    apiClient
        .get<ApiResponse<'/users/check/{username}', 'get'>>(`/users/check/${encodeURIComponent(username)}`, {
            params: { type },
        })
        .then((res) => res.data);

// The public events a host or venue profile's account owns: [{ kind, name, game, path, date, location, verified }].
export const getProfileEvents = (publicId: string) =>
    apiClient.get<ProfileEvent[]>(`/users/profiles/${encodeURIComponent(publicId)}/events`).then((res) => res.data);

// A public profile, plus `others`: the same account's other profiles, for the view switcher.
export const getProfile = (publicId: string) =>
    apiClient
        .get<ApiResponse<'/users/profiles/{public_id}', 'get'>>(`/users/profiles/${encodeURIComponent(publicId)}`)
        .then((res) => res.data);

// { verified, default_profile, profiles }. 404 means sign-up isn't finished yet.
export const getMe = (token: Token) =>
    apiClient.get<ApiResponse<'/users/me', 'get'>>(`/users/me`, authHeader(token)).then((res) => res.data);

// Everything the user can edit on one of their profiles.
export const getProfileSettings = (type: ProfileType, token: Token) =>
    apiClient
        .get<ApiResponse<'/users/me/profiles/{profile_type}', 'get'>>(`/users/me/profiles/${type}`, authHeader(token))
        .then((res) => res.data);

// Same FormData shape as sign-up, but `data` is a single profile and the file is `profile_picture`.
export const addProfile = (payload: FormData, token: Token) =>
    apiClient
        .post<ApiResponse<'/users/me/profiles', 'post'>>(`/users/me/profiles`, payload, authHeader(token))
        .then((res) => res.data);

// `changes` holds only the fields being saved: { bio, bracket_hosting, other_roles,
// other_role_detail, links, details: {...} }. Returns the profile's full settings.
export const updateProfileSettings = (type: ProfileType, changes: ApiSchema<'ProfileUpdate'>, token: Token) =>
    apiClient
        .patch<ApiResponse<'/users/me/profiles/{profile_type}', 'patch'>>(
            `/users/me/profiles/${type}`,
            changes,
            authHeader(token),
        )
        .then((res) => res.data);

// `payload` is a FormData with a `profile_picture` file. Returns the profile's settings.
export const updateProfilePicture = (type: ProfileType, payload: FormData, token: Token) =>
    apiClient
        .put<ApiResponse<'/users/me/profiles/{profile_type}/profile-picture', 'put'>>(
            `/users/me/profiles/${type}/profile-picture`,
            payload,
            authHeader(token),
        )
        .then((res) => res.data);

// Returns the profile's settings.
export const changeUsername = (type: ProfileType, username: string, token: Token) =>
    apiClient
        .patch<ApiResponse<'/users/me/profiles/{profile_type}/username', 'patch'>>(
            `/users/me/profiles/${type}/username`,
            { username },
            authHeader(token),
        )
        .then((res) => res.data);

// Returns the same shape as getMe.
export const setDefaultProfile = (type: ProfileType, token: Token) =>
    apiClient
        .patch<ApiResponse<'/users/me/default-profile', 'patch'>>(
            `/users/me/default-profile`,
            { type },
            authHeader(token),
        )
        .then((res) => res.data);

// Returns the updated /me. 409 if it's the account's only profile.
export const deleteProfile = (type: ProfileType, token: Token) =>
    apiClient
        .delete<ApiResponse<'/users/me/profiles/{profile_type}', 'delete'>>(
            `/users/me/profiles/${type}`,
            authHeader(token),
        )
        .then((res) => res.data);

export const deleteAccount = (token: Token) =>
    apiClient.delete<ApiResponse<'/users/me', 'delete'>>(`/users/me`, authHeader(token)).then((res) => res.data);
