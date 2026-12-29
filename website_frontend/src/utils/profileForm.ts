// Converts between the wizards' flat form fields and the backend's profile shape:
// { type, username, picture, bio, bracket_hosting, other_roles, other_role_detail, details: {...} }.
// Used by sign-up, adding a profile and profile settings, so all three send the same thing.

import { TOS_VERSION } from './legal';
import {
    NO_BRACKET_TYPES,
    PROFILE_TYPES,
    bioField,
    bracketField,
    copyBioField,
    copyPictureField,
    pictureField,
    usernameField,
    type ProfileType,
} from './profiles';
import type { ApiSchema } from 'types/api';

type ProfileSettings = ApiSchema<'ProfileSettingsOut'>;
type ProfileUpdate = ApiSchema<'ProfileUpdate'>;
type Venue = ApiSchema<'VenueOut'>;
type YesNo = 'yes' | 'no';

// A settings response only has its own type's details. This is what reading any type's fields gives.
type AnyProfileDetails = Partial<
    ApiSchema<'PlayerSettings'> & ApiSchema<'HostSettings'> & ApiSchema<'VenueSettings'> & ApiSchema<'OrgSettings'>
>;

// The settings form's values. Fields of the other profile types are there too, blank.
export type ProfileSettingsFormValues = {
    username: string;
    bio: string;
    bracket_hosting: YesNo;
    other_roles: string[];
    other_role_detail: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    gender: string;
    date_of_birth: string;
    country: string;
    interests: string[];
    other_games: string;
    organization: string;
    host_country: string;
    hosted_games: string[];
    other_hosted_games: string;
    event_types: string[];
    org_country: string;
    org_games: string[];
    other_org_games: string;
    website: string;
    contact_email: string;
    venues: Venue[];
};

type OrgTeamRow = { name?: string; games?: string[] };

// What the sign-up, add-a-profile and settings forms can hold between them. Each fills in its own part.
export type ProfileFormValues = Partial<ProfileSettingsFormValues> & {
    org_teams?: OrgTeamRow[];
    signup_path?: (ProfileType | 'other')[];
    default_profile?: ProfileType;
    default_bio?: string;
    tos_accepted?: boolean;
} & Partial<Record<ReturnType<typeof usernameField | typeof bioField>, string>> &
    Partial<Record<ReturnType<typeof bracketField>, YesNo>> &
    Partial<Record<ReturnType<typeof pictureField>, ArrayLike<File> | null>> &
    Partial<Record<ReturnType<typeof copyPictureField | typeof copyBioField>, boolean>>;

// The form fields a profile update can save.
export type ProfileFormField = Exclude<keyof ProfileSettingsFormValues, 'username'> | 'org_teams';

export type PictureSource = 'upload' | 'copy_default' | null;

// One profile in the `data` JSON of POST /register or POST /me/profiles. Written by hand: the schema only has
// `data` as a string.
export type ProfileEntry = {
    type: ProfileType;
    username: string;
    picture: PictureSource;
    bio: string | null;
    details: Record<string, unknown>;
    bracket_hosting?: boolean;
    other_roles?: string[];
    other_role_detail?: string | null;
};

export type SignUpData = {
    default_profile: ProfileType;
    profiles: ProfileEntry[];
    tos_accepted: boolean;
    tos_version: string;
};

export type ProfileRequest<Data> = {
    data: Data;
    files: Record<string, File>;
};

// Fields stored on the profile itself (shared by every type).
const PROFILE_FIELDS: ProfileFormField[] = ['bio', 'bracket_hosting', 'other_roles', 'other_role_detail'];

// Fields stored in `details`, per type. The form's `venues` is sent as `details.locations`.
// Game accounts (battlenet, steam, ...) will be linked by signing in to the platform, not typed in.
const DETAIL_FIELDS: Record<ProfileType, ProfileFormField[]> = {
    player: [
        'first_name',
        'last_name',
        'phone_number',
        'gender',
        'date_of_birth',
        'country',
        'interests',
        'other_games',
    ],
    host: ['organization', 'host_country', 'hosted_games', 'other_hosted_games', 'event_types'],
    venue: ['venues'],
    // The org's name is its username, so it isn't a detail field.
    org: ['org_country', 'org_games', 'other_org_games', 'org_teams', 'website', 'contact_email'],
};

// The org form fields are prefixed so they can't clash with a host's on a combined sign-up.
const DETAIL_KEY: Partial<Record<ProfileFormField, string>> = {
    venues: 'locations',
    org_games: 'games',
    other_org_games: 'other_games',
    org_teams: 'teams',
};

// Optional text columns: a cleared input is saved as null rather than "" (date_of_birth is a
// DATE, so "" would be rejected).
const NULLABLE_FIELDS = new Set<ProfileFormField>([
    'bio',
    'other_role_detail',
    'phone_number',
    'gender',
    'date_of_birth',
    'country',
    'other_games',
    'other_hosted_games',
    'other_org_games',
    'website',
    'contact_email',
]);

const EMPTY_VENUE: Venue = { name: '', location: '' };

export function toApiValue(field: 'bracket_hosting', value: YesNo | undefined): boolean;
export function toApiValue(field: 'bio' | 'other_role_detail', value: string): string | null;
export function toApiValue(field: ProfileFormField, value: ProfileFormValues[ProfileFormField]): unknown;
export function toApiValue(field: ProfileFormField, value: ProfileFormValues[ProfileFormField]): unknown {
    if (field === 'bracket_hosting') return value === 'yes';
    // Blank venue rows (like the default empty one) aren't real venues.
    if (field === 'venues') {
        return (
            (value ?? [])
                // @ts-expect-error -- only the venues field holds venues, but checking `field` doesn't narrow `value`
                .map((v: Venue) => ({ name: v.name.trim(), location: v.location.trim() }))
                .filter((v: Venue) => v.name && v.location)
        );
    }
    // Teams named at sign-up; blank rows are skipped.
    if (field === 'org_teams') {
        return (
            (value ?? [])
                // @ts-expect-error -- only org_teams holds team rows, but checking `field` doesn't narrow `value`
                .map((t: OrgTeamRow) => ({ name: (t.name ?? '').trim(), games: t.games ?? [] }))
                .filter((t: OrgTeamRow) => t.name)
        );
    }
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (NULLABLE_FIELDS.has(field) && trimmed === '') return null;
        return trimmed;
    }
    return value;
}

// `details` for one profile type from the form values. Only fields that have a value are
// included, so the backend's own defaults apply to the rest.
function detailsFor(type: ProfileType, values: ProfileFormValues) {
    const details: Record<string, unknown> = {};
    for (const field of DETAIL_FIELDS[type]) {
        if (values[field] === undefined) continue;
        details[DETAIL_KEY[field] ?? field] = toApiValue(field, values[field]);
    }
    return details;
}

// One profile entry for POST /register or POST /me/profiles.
// - picture: "upload", "copy_default" or null (see the backend's ProfileBase).
// - bio: the bio text to save (already resolved from "same as my default").
// - includeOtherRoles: the Get Started step's "Other" sub-roles; only sign-up asks for them.
export function buildProfileEntry(
    type: ProfileType,
    values: ProfileFormValues,
    {
        picture = null,
        bio = '',
        includeOtherRoles = false,
    }: { picture?: PictureSource; bio?: string | null; includeOtherRoles?: boolean } = {},
): ProfileEntry {
    const entry: ProfileEntry = {
        type,
        // @ts-expect-error -- the forms can't be submitted without a username for each profile being created
        username: values[usernameField(type)].trim(),
        picture,
        bio: toApiValue('bio', bio ?? ''),
        details: detailsFor(type, values),
    };

    // Linked accounts are "coming soon" at sign-up and add-a-profile, so no `links` are sent;
    // they're edited later from the profile page's link editor.

    // Asked per profile for host and venue profiles (left unanswered, the backend defaults it to
    // on). Players and organizations can never host brackets, so they always send false.
    if (NO_BRACKET_TYPES.includes(type)) {
        entry.bracket_hosting = false;
    } else if (values[bracketField(type)] !== undefined) {
        entry.bracket_hosting = toApiValue('bracket_hosting', values[bracketField(type)]);
    }

    if (includeOtherRoles && (values.signup_path ?? []).includes('other')) {
        const roles = values.other_roles ?? [];
        entry.other_roles = roles;
        if (roles.includes('Other')) {
            entry.other_role_detail = toApiValue('other_role_detail', values.other_role_detail ?? '');
        }
    }

    return entry;
}

const pickedFile = (values: ProfileFormValues, type: ProfileType): File | null =>
    values[pictureField(type)]?.[0] ?? null;

// Where one non-default profile's photo comes from. "Same as my default" wins over a file
// picked earlier, but only when the default actually has a photo to copy.
function otherPicture(
    values: ProfileFormValues,
    type: ProfileType,
    defaultHasPicture: boolean,
): { picture: PictureSource; file: File | null } {
    if (values[copyPictureField(type)] && defaultHasPicture) return { picture: 'copy_default', file: null };
    const file = pickedFile(values, type);
    return file ? { picture: 'upload', file } : { picture: null, file: null };
}

// Sign-up's multipart body. Every profile has its own photo and bio; a profile other than the
// default can reuse the default's instead (the photo as a server-side copy, the bio as text).
// Returns { data, files }: `data` is the JSON for the `data` field, `files` maps field name -> File.
export function buildSignUpRequest(values: ProfileFormValues): ProfileRequest<SignUpData> {
    const types = PROFILE_TYPES.filter((type) => (values.signup_path ?? []).includes(type));
    // @ts-expect-error -- includes() doesn't take undefined, but with no default picked it's just false
    const defaultProfile: ProfileType = types.includes(values.default_profile) ? values.default_profile : types[0];
    const defaultFile = pickedFile(values, defaultProfile);
    const defaultBio = values[bioField(defaultProfile)] ?? '';
    const files: Record<string, File> = {};

    const profiles = types.map((type) => {
        let picture: PictureSource;
        if (type === defaultProfile) {
            picture = defaultFile ? 'upload' : null;
            if (defaultFile) files[`profile_picture_${type}`] = defaultFile;
        } else {
            const chosen = otherPicture(values, type, !!defaultFile);
            picture = chosen.picture;
            if (chosen.file) files[`profile_picture_${type}`] = chosen.file;
        }

        const bio = type !== defaultProfile && values[copyBioField(type)] ? defaultBio : values[bioField(type)];
        return buildProfileEntry(type, values, { picture, bio, includeOtherRoles: true });
    });

    // The sign-up wizard can't submit until the Terms box is ticked; the backend refuses
    // registration without it and stamps the acceptance time itself.
    const tos = { tos_accepted: !!values.tos_accepted, tos_version: TOS_VERSION };
    return { data: { default_profile: defaultProfile, profiles, ...tos }, files };
}

// POST /me/profiles: one profile. "Same as my default" copies the account's default profile's
// photo (server-side) or bio (`default_bio`, read from its public profile).
// defaultHasPicture: whether the default profile has a photo to copy.
export function buildAddProfileRequest(
    type: ProfileType,
    values: ProfileFormValues,
    { defaultHasPicture = false }: { defaultHasPicture?: boolean } = {},
): ProfileRequest<ProfileEntry> {
    const { picture, file } = otherPicture(values, type, defaultHasPicture);
    const bio = values[copyBioField(type)] ? values.default_bio : values[bioField(type)];

    return {
        data: buildProfileEntry(type, values, { picture, bio }),
        files: file ? { profile_picture: file } : {},
    };
}

// The FormData both multipart endpoints take.
export function toFormData({ data, files }: ProfileRequest<SignUpData | ProfileEntry>): FormData {
    const payload = new FormData();
    payload.append('data', JSON.stringify(data));
    for (const [name, file] of Object.entries(files)) {
        payload.append(name, file);
    }
    return payload;
}

// GET /me/profiles/{type} -> the settings form's values.
export function toFormValues(settings: ProfileSettings): ProfileSettingsFormValues {
    const text = (value: string | null | undefined) => value ?? '';
    const details: AnyProfileDetails = settings.details ?? {};
    const isOrg = settings.type === 'org';

    return {
        username: settings.username,
        bio: text(settings.bio),
        bracket_hosting: settings.bracket_hosting ? 'yes' : 'no',
        other_roles: settings.other_roles ?? [],
        other_role_detail: text(settings.other_role_detail),

        first_name: text(details.first_name),
        last_name: text(details.last_name),
        phone_number: text(details.phone_number),
        gender: text(details.gender),
        date_of_birth: text(details.date_of_birth),
        country: text(details.country),
        interests: details.interests ?? [],
        other_games: isOrg ? '' : text(details.other_games),

        organization: text(details.organization),
        host_country: text(details.host_country),
        hosted_games: details.hosted_games ?? [],
        other_hosted_games: text(details.other_hosted_games),
        event_types: details.event_types ?? [],

        // An org's details share key names with a host's, so only read them for an org.
        org_country: settings.type === 'org' ? text(details.org_country) : '',
        org_games: settings.type === 'org' ? (details.games ?? []) : [],
        other_org_games: settings.type === 'org' ? text(details.other_games) : '',
        website: settings.type === 'org' ? text(details.website) : '',
        contact_email: settings.type === 'org' ? text(details.contact_email) : '',

        venues:
            // @ts-expect-error -- `undefined > 0` is false, so having no locations gives the blank row
            details.locations?.length > 0
                ? // @ts-expect-error -- the length check above means there are locations, but `?.length > 0` can't narrow
                  details.locations.map((v) => ({ name: v.name, location: v.location }))
                : [EMPTY_VENUE],
    };
}

// PATCH /me/profiles/{type} body for the changed fields. Fields that don't belong to this
// profile type are dropped. Returns null when there's nothing to send.
export function buildProfileUpdate(
    type: ProfileType,
    changedFields: ProfileFormField[],
    values: ProfileFormValues,
): ProfileUpdate | null {
    const update: ProfileUpdate = {};
    const details: Record<string, unknown> = {};

    for (const field of changedFields) {
        if (PROFILE_FIELDS.includes(field)) {
            // @ts-expect-error -- PROFILE_FIELDS are all ProfileUpdate's own fields, but includes() can't narrow `field`
            update[field] = toApiValue(field, values[field]);
        } else if (DETAIL_FIELDS[type].includes(field)) {
            details[DETAIL_KEY[field] ?? field] = toApiValue(field, values[field]);
        }
    }

    if (Object.keys(details).length > 0) update.details = details;
    return Object.keys(update).length > 0 ? update : null;
}
