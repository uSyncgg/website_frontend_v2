import type { AxiosResponse } from 'axios';
import apiClient from './apiClient';
import type { ApiResponse, ApiSchema } from 'types/api';
import type { ProfileType } from 'utils/profiles';

type Token = string | null | undefined;
type Team = ApiSchema<'TeamOut'>;
type TeamRole = ApiSchema<'TeamRoleUpdate'>['role'];

// POST /teams takes its body as JSON in a form field, so the API schema doesn't describe it.
type NewTeam = {
    owner_type: ProfileType;
    name: string;
    games: string[];
    invites: string[];
    picture?: File | null;
};

// Teams (the backend's /teams routes). A team is owned by one of an account's profiles (an
// org's teams, or a player's own team). A team looks like:
// { public_id, name, game, picture, created_at, owner: { type, username, public_id, profile_picture },
//   my_role: 'owner' | 'captain' | 'player' | null,
//   members: [{ public_id, username, profile_picture, role }],
//   invites: [{ id, public_id, username, profile_picture, created_at }] (owner only) }
const auth = (token: Token) => (token ? { headers: { Authorization: `Bearer ${token}` } } : {});
const data = <Body>(res: AxiosResponse<Body>) => res.data;
const team = (id: string) => `/teams/${encodeURIComponent(id)}`;

// Every team the account owns or plays on.
export const getMyTeams = (token: Token) =>
    apiClient.get<ApiResponse<'/teams/me', 'get'>>('/teams/me', auth(token)).then(data);

// A team's public page (signed in, it also fills in my_role and, for the owner, invites).
export const getTeam = (teamId: string, token: Token) =>
    apiClient.get<ApiResponse<'/teams/{team_id}', 'get'>>(team(teamId), auth(token)).then(data);

// Player profiles matching `q` (2+ characters), for the invite picker.
export const searchPlayers = (q: string, token: Token) =>
    apiClient
        .get<ApiResponse<'/teams/players/search', 'get'>>('/teams/players/search', { ...auth(token), params: { q } })
        .then(data);

// { owner_type, name, game, invites: [username] } plus an optional picture File.
export const createTeam = ({ picture, ...body }: NewTeam, token: Token) => {
    const payload = new FormData();
    payload.append('data', JSON.stringify(body));
    if (picture) payload.append('picture', picture);
    return apiClient.post<ApiResponse<'/teams', 'post'>>('/teams', payload, auth(token)).then(data);
};

export const updateTeam = (teamId: string, body: ApiSchema<'TeamUpdate'>, token: Token) =>
    apiClient.patch<ApiResponse<'/teams/{team_id}', 'patch'>>(team(teamId), body, auth(token)).then(data);

export const updateTeamPicture = (teamId: string, file: File, token: Token) => {
    const payload = new FormData();
    payload.append('picture', file);
    return apiClient
        .put<ApiResponse<'/teams/{team_id}/picture', 'put'>>(`${team(teamId)}/picture`, payload, auth(token))
        .then(data);
};

export const deleteTeam = (teamId: string, token: Token) =>
    apiClient.delete<ApiResponse<'/teams/{team_id}', 'delete'>>(team(teamId), auth(token));

export const leaveTeam = (teamId: string, token: Token) =>
    apiClient.post<ApiResponse<'/teams/{team_id}/leave', 'post'>>(`${team(teamId)}/leave`, null, auth(token));

export const invitePlayer = (teamId: string, username: string, token: Token) =>
    apiClient
        .post<ApiResponse<'/teams/{team_id}/invites', 'post'>>(`${team(teamId)}/invites`, { username }, auth(token))
        .then(data);

export const cancelInvite = (teamId: string, inviteId: string, token: Token) =>
    apiClient
        .delete<ApiResponse<'/teams/{team_id}/invites/{invite_id}', 'delete'>>(
            `${team(teamId)}/invites/${inviteId}`,
            auth(token),
        )
        .then(data);

// role: 'captain' | 'player'. A captain can enter the team in events.
export const setMemberRole = (teamId: string, playerId: string, role: TeamRole, token: Token) =>
    apiClient
        .patch<ApiResponse<'/teams/{team_id}/members/{player_id}', 'patch'>>(
            `${team(teamId)}/members/${encodeURIComponent(playerId)}`,
            { role },
            auth(token),
        )
        .then(data);

export const removeMember = (teamId: string, playerId: string, token: Token) =>
    apiClient
        .delete<ApiResponse<'/teams/{team_id}/members/{player_id}', 'delete'>>(
            `${team(teamId)}/members/${encodeURIComponent(playerId)}`,
            auth(token),
        )
        .then(data);

// The invited player's side: [{ id, team, invited_by, created_at }].
export const getMyInvites = (token: Token) =>
    apiClient.get<ApiResponse<'/teams/invites/me', 'get'>>('/teams/invites/me', auth(token)).then(data);

export const respondToInvite = (inviteId: string, accept: boolean, token: Token) =>
    apiClient
        .post<ApiResponse<'/teams/invites/{invite_id}/accept' | '/teams/invites/{invite_id}/decline', 'post'>>(
            `/teams/invites/${inviteId}/${accept ? 'accept' : 'decline'}`,
            null,
            auth(token),
        )
        .then(data);

export const teamUrl = (t: Pick<Team, 'public_id'>) => `/teams/${encodeURIComponent(t.public_id)}`;

export const ROLE_LABELS: Partial<Record<string, string>> = { owner: 'Owner', captain: 'Captain', player: 'Player' };
