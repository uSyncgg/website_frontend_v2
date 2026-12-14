// Type tests for the signed-in user context, checked by `npm run type-check`. Nothing imports this file, so it never ships.
import type { ApiResponse } from 'types/api';
import type { CurrentUser, CurrentUserStatus } from './CurrentUserContext';
import { useCurrentUser } from './CurrentUserContext';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

type Me = ApiResponse<'/users/me', 'get'>;

export type MeIsTheUsersMeResponse = Expect<Equal<CurrentUser['me'], Me | null>>;

// Switching or deleting a profile answers with the new /me, which the context stores as `me`.
export type SwitchingAnswersWithMe = Expect<Equal<ApiResponse<'/users/me/default-profile', 'patch'>, Me>>;
export type RemovingAnswersWithMe = Expect<Equal<ApiResponse<'/users/me/profiles/{profile_type}', 'delete'>, Me>>;

export type DefaultProfileIsOneOfMyProfiles = Expect<
    Equal<CurrentUser['defaultProfile'], CurrentUser['profiles'][number] | null>
>;

export type StatusIsOneOfFive = Expect<
    Equal<CurrentUserStatus, 'loading' | 'anonymous' | 'incomplete' | 'complete' | 'error'>
>;

export type SwitchingTakesAProfileType = Expect<
    Equal<Parameters<CurrentUser['switchProfile']>[0], Me['profiles'][number]['type']>
>;

export type ReadersGetTheCurrentUser = Expect<Equal<ReturnType<typeof useCurrentUser>, CurrentUser>>;

export const switchToHost = (currentUser: CurrentUser) => currentUser.switchProfile('host');

// @ts-expect-error 'team' isn't a profile type, so switching to it is a type error.
export const switchToTeam = (currentUser: CurrentUser) => currentUser.switchProfile('team');
