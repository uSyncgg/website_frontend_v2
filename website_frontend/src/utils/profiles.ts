import type { ApiSchema } from 'types/api';

export type ProfileSummary = ApiSchema<'ProfileSummary'>;
/** One of the account's own profiles, as only its owner sees it. */
export type OwnProfileSummary = ApiSchema<'OwnProfileSummary'>;
export type ProfileType = ProfileSummary['type'];
type ProfileLink = Pick<ProfileSummary, 'public_id' | 'username'>;
type WithProfileType = Pick<ProfileSummary, 'type'>;

// Profile types in display order. An account has at most one profile of each.
export const PROFILE_TYPES: ProfileType[] = ['player', 'host', 'venue', 'org'];

export const PROFILE_LABELS: Record<ProfileType, string> = {
    player: 'Player',
    host: 'Host',
    venue: 'Venue',
    org: 'Organization',
};

// Profile types that can never create brackets: organizations, and players (only Host and venue
// profiles, acting as commission-based admins, run brackets - see the Terms of Service, Section 7).
export const NO_BRACKET_TYPES: ProfileType[] = ['org', 'player'];

// Sign-up and add-a-profile give each profile type its own username form field.
export const usernameField = (type: ProfileType): `username_${ProfileType}` => `username_${type}`;

// ...and its own photo and bio fields. `copyPictureField`/`copyBioField` are the "same as my
// default profile" checkboxes.
export const pictureField = (type: ProfileType): `profile_picture_${ProfileType}` => `profile_picture_${type}`;
export const bioField = (type: ProfileType): `bio_${ProfileType}` => `bio_${type}`;
export const copyPictureField = (type: ProfileType): `copy_picture_${ProfileType}` => `copy_picture_${type}`;
export const copyBioField = (type: ProfileType): `copy_bio_${ProfileType}` => `copy_bio_${type}`;
export const bracketField = (type: ProfileType): `bracket_hosting_${ProfileType}` => `bracket_hosting_${type}`;
// The profile's linked accounts on sign-up/add-a-profile: { platform: typed value }.
export const linksField = (type: ProfileType): `links_${ProfileType}` => `links_${type}`;

// Public profile link. The public_id finds the profile; the username is only there so the
// URL reads well, and the page fixes it up if the profile has been renamed since.
export const profileUrl = (profile: ProfileLink) =>
    `/profile/${encodeURIComponent(profile.public_id)}/${encodeURIComponent(profile.username)}`;

// A player's stats page: every linked game, or one game by its slug. Shareable like the profile.
export const statsUrl = (profile: ProfileLink, gameSlug?: string | null) =>
    `${profileUrl(profile)}/stats${gameSlug ? `/${encodeURIComponent(gameSlug)}` : ''}`;

export const settingsUrl = (type: ProfileType) => `/settings/profile/${type}`;

export const isHostingProfile = (profile: WithProfileType | null | undefined): boolean =>
    !!profile && !NO_BRACKET_TYPES.includes(profile.type);

export const canHostBrackets = (
    profile: Pick<OwnProfileSummary, 'type' | 'bracket_hosting'> | null | undefined,
): boolean => isHostingProfile(profile) && !!profile?.bracket_hosting;

/** Events are posted from host profiles only, whatever their bracket hosting. Venues can't post for now. */
export const canPostEvents = (profile: WithProfileType | null | undefined): boolean => profile?.type === 'host';

/** The profile an account posts events from, if it has one. */
export const postingProfile = <Profile extends WithProfileType>(profiles: Profile[]): Profile | undefined =>
    profiles.find(canPostEvents);

/** Links to post an event also show to visitors and players, who are told what they need. Venues aren't offered any. */
export const isOfferedPosting = (viewingAs: WithProfileType | null | undefined): boolean => viewingAs?.type !== 'venue';

export const addProfileUrl = (type: ProfileType) => `/settings/profile/add/${type}`;

// Sorts profiles (or anything with a `type`) into PROFILE_TYPES order.
export const byProfileType = (a: WithProfileType, b: WithProfileType) =>
    PROFILE_TYPES.indexOf(a.type) - PROFILE_TYPES.indexOf(b.type);

// The types the account doesn't have yet, i.e. the ones it can still add.
export const missingProfileTypes = (profiles: WithProfileType[] = []) =>
    PROFILE_TYPES.filter((type) => !profiles.some((profile) => profile.type === type));
