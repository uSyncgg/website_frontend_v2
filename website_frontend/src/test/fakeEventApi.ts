import type {
    DraftEvent,
    DraftFields,
    DraftProblems,
    OwnImages,
    PublishedDraft,
    SavedDraftFields,
} from 'services/eventDrafts';
import type { AddressMatch } from 'services/addresses';
import type { BracketMeta, HostedEvent } from 'services/brackets';
import type { Wallet } from 'services/wallet';
import type { ConversionForm, ConversionStart, ConvertedEvent, ListingChanges, ListingToEdit } from 'services/events';
import type { ApiSchema } from 'types/api';
import type { FieldError } from 'utils/apiError';
import type { OwnProfileSummary, ProfileSummary, ProfileType } from 'utils/profiles';
import { formatMoney } from 'utils/moneyFormat';
import { localStartIn, startAt } from 'utils/zonedTime';
import { bracketSummary, page } from './bracketFixtures';
import { listingRow } from './ownListings';
import type { TournamentPage } from './tournamentPage';

// Stands in for services/apiClient on the event form's pages and the Event Dashboard, and keeps Draft Events as the API does.
// Use with jest.mock('services/apiClient', () => require('test/fakeEventApi')).

export const hostProfile: OwnProfileSummary = {
    type: 'host',
    username: 'HostCo',
    public_id: 'hostpub',
    bracket_hosting: true,
};
export const playerProfile: OwnProfileSummary = {
    ...hostProfile,
    type: 'player',
    username: 'Plays',
    public_id: 'playpub',
};

/** Viewed as its first profile. */
type Account = { profiles: OwnProfileSummary[]; error?: ApiError };
type Method = 'get' | 'post' | 'patch';
type PlannedFailure = 'get' | 'post' | 'patch' | 'put' | 'delete';
type HostedDetails = Pick<ApiSchema<'EventUpdate'>, 'name' | 'description'>;
type AddressPick = { address: string; reference: string };
export type SentRequest = { method: Method; path: string; body?: DraftFields };
/** `file` is the name of the uploaded one, or null when the image was removed. */
type ImageChange = { path: string; file: string | null };
export type ApiError = { response?: { status: number; data: { detail: unknown; errors?: FieldError[] } } };

export const apiError = (status: number, detail: unknown): ApiError => ({ response: { status, data: { detail } } });
export const offline: ApiError = {};
/** What the API answers when a field's own type refuses its value. */
export const fieldRefused = (field: keyof DraftFields, message: string): ApiError =>
    apiError(422, [{ type: 'value_error', loc: ['body', field], msg: `Value error, ${message}` }]);
/** What the API answers when what's saved can't be published. */
export const publishRefused = (...errors: FieldError[]): ApiError => ({
    response: { status: 422, data: { detail: errors.map(({ message }) => message).join(' '), errors } },
});

/** The games the API has, trimmed down. */
export const bracketMeta: BracketMeta = {
    games: [
        {
            key: 'call_of_duty',
            name: 'Call of Duty',
            titles: [
                { key: 'black_ops_7', name: 'Black Ops 7', year: 2025, modes: ['search_and_destroy', 'hardpoint'] },
                { key: 'warzone', name: 'Warzone', year: 2022, modes: ['battle_royale'] },
            ],
            modes: [
                { key: 'search_and_destroy', name: 'Search and Destroy' },
                { key: 'hardpoint', name: 'Hardpoint' },
                { key: 'battle_royale', name: 'Battle Royale' },
            ],
            rulesets: [
                { key: 'cdl', name: 'CDL Competitive Settings', url: 'https://cdl.example/rules', title: null },
                {
                    key: 'black_ops_7_only',
                    name: 'Black Ops 7 Rules',
                    url: 'https://rules.example/bo7',
                    title: 'black_ops_7',
                },
            ],
        },
        { key: 'halo', name: 'Halo', titles: [], modes: [], rulesets: [] },
    ],
    formats: [
        {
            key: 'single_elim',
            label: 'Single Elimination',
            description: 'Lose once and you are out.',
            hasFinal: true,
            minEntrants: 2,
        },
        {
            key: 'double_elim',
            label: 'Double Elimination',
            description: 'Lose twice to be out.',
            hasFinal: true,
            minEntrants: 2,
        },
        { key: 'swiss', label: 'Swiss', description: 'Paired by record.', hasFinal: false, minEntrants: 2 },
    ],
};

type FindProblems = (form: SavedDraftFields) => Partial<DraftProblems>;

let account: Account;
let switches: ProfileType[];
let heldSwitches: Promise<void>;
let drafts: Map<string, SavedDraftFields>;
let lastEdits: Map<string, string>;
let hostedEvents: ReturnType<typeof bracketSummary>[];
let tournamentPages: Map<string, TournamentPage>;
let fullEvents: Map<string, { event: HostedEvent; address: string | null; matchedAddress: string | null }>;
let detailSaves: HostedDetails[];
let failures: Map<string, ApiError>;
let requests: SentRequest[];
let saveErrors: ApiError[];
let heldSaves: Promise<void>;
let findProblems: FindProblems;
let publishErrors: ApiError[];
let places: FoundPlace[];
let searches: string[];
let picks: AddressPick[];
let heldPicks: Promise<void>;
let imageChanges: ImageChange[];
let players: ProfileSummary[];
let lookUps: string[];
let wallet: Wallet;
let unknownTimezones: string[];
let listings: Map<string, ListingToEdit>;
let listingSaves: ListingChanges[];
let conversionStarts: Map<string, ConversionStart>;
let conversions: ConversionForm[];

beforeEach(() => {
    account = { profiles: [hostProfile] };
    switches = [];
    heldSwitches = Promise.resolve();
    drafts = new Map();
    lastEdits = new Map();
    hostedEvents = [];
    tournamentPages = new Map();
    fullEvents = new Map();
    detailSaves = [];
    failures = new Map();
    requests = [];
    saveErrors = [];
    heldSaves = Promise.resolve();
    findProblems = () => ({});
    publishErrors = [];
    places = [];
    searches = [];
    picks = [];
    heldPicks = Promise.resolve();
    imageChanges = [];
    players = [];
    lookUps = [];
    unknownTimezones = [];
    listings = new Map();
    listingSaves = [];
    conversionStarts = new Map();
    conversions = [];
    haveWallet({ depositedCents: 0 });
});

/** Makes a function that holds some requests until the function it returns is called. */
const holder = (hold: (held: Promise<void>) => void) => (): (() => void) => {
    let release = () => {};
    hold(
        new Promise((resolve) => {
            release = resolve;
        }),
    );
    return () => release();
};

const CREATED_AT = '2027-01-01T12:00:00Z';

export const signInAs = (next: Account) => {
    account = next;
};
/** Every profile the account asked to be viewed as, failed ones too. */
export const switchesSent = (): ProfileType[] => switches;
/** Switching profile waits for the function this returns to be called. */
export const holdSwitches = holder((held) => {
    heldSwitches = held;
});
export const haveDraft = (id: string, form: SavedDraftFields, lastEdit = CREATED_AT) => {
    drafts.set(id, form);
    lastEdits.set(id, lastEdit);
};
export const haveHostedEvents = (...events: ReturnType<typeof bracketSummary>[]) => {
    hostedEvents = events;
};
/** One hosted event with everything about it. `address` is a LAN's as its host typed it. */
export const haveFullEvent = (
    event: HostedEvent,
    address: string | null = null,
    matchedAddress: string | null = null,
) => {
    fullEvents.set(event.id, { event, address, matchedAddress });
};
/** What every save of a hosted event's details changed, refused ones too. */
export const detailSavesSent = (): HostedDetails[] => detailSaves;
/** A listed event the account owns, which its dashboard lists and its edit page opens. */
export const haveListing = (listing: ListingToEdit) => {
    listings.set(listing.id, listing);
};
/** What every save of a listed event changed, refused ones too. */
export const listingSavesSent = (): ListingChanges[] => listingSaves;

/** A listed event the account owns that can convert, and what its form starts with. */
export const haveConvertible = (listing: ListingToEdit, start: ConversionStart) => {
    haveListing(listing);
    conversionStarts.set(listing.id, start);
};
/** Every try at converting a listed event, refused ones too. */
export const conversionsSent = (): ConversionForm[] => conversions;

/** What the Event Page at its path loads. */
export const haveTournamentPage = (tournament: TournamentPage) => {
    tournamentPages.set(`/events/tournaments${tournament.path}/information`, tournament);
};
/** The next request to this address fails with this, once. */
export const failNext = (method: PlannedFailure, path: string, error: ApiError) => {
    failures.set(`${method} ${path}`, error);
};
export const deleteDraft = (id: string) => {
    drafts.delete(id);
};
export const savedDraft = (id: string): SavedDraftFields | undefined => drafts.get(id);
/** Every create and save sent, refused ones too. */
export const savesSent = (): SentRequest[] =>
    requests.filter(({ method, path }) => method !== 'get' && !path.endsWith(PUBLISH));
/** Every try at publishing, refused ones too, by path. */
export const publishesSent = (): string[] =>
    requests.filter(({ path }) => path.endsWith(PUBLISH)).map(({ path }) => path);
/** What checking and publishing find wrong with a saved form. Nothing by default. */
export const haveProblems = (find: FindProblems) => {
    findProblems = find;
};
/** The next tries at publishing fail with these, one each, whatever checking finds. */
export const failPublishing = (...errors: ApiError[]) => {
    publishErrors = errors;
};
/** The next saves fail with these, one each. */
export const failSaves = (...errors: ApiError[]) => {
    saveErrors = errors;
};
/** Every upload and removal of an image, refused ones too. */
export const imageChangesSent = (): ImageChange[] => imageChanges;
/** Saves, image uploads and publishing wait for the function this returns to be called. */
export const holdSaves = holder((held) => {
    heldSaves = held;
});

export type FoundPlace = AddressMatch;
/** What every address search finds. Nothing by default. */
export const havePlaces = (...found: FoundPlace[]) => {
    places = found;
};
/** Every address searched for. */
export const searchesSent = (): string[] => searches;
/** Every match picked, refused ones too. */
export const picksSent = (): AddressPick[] => picks;
/** Picks wait for the function this returns to be called. */
export const holdPicks = holder((held) => {
    heldPicks = held;
});

/** The players there are, to search for and to look up. */
export const havePlayers = (...usernames: string[]) => {
    players = usernames.map((username) => ({
        type: 'player',
        username,
        public_id: username.toLowerCase(),
        profile_picture: null,
    }));
};
/** Every profile looked up by its id, failed ones too. */
export const lookUpsSent = (): string[] => lookUps;

/** What's in the host's wallet. Nothing by default. */
export const haveWallet = ({
    depositedCents = 0,
    earningsCents = 0,
    frozen = false,
}: Partial<Pick<Wallet, 'depositedCents' | 'earningsCents' | 'frozen'>>) => {
    wallet = {
        depositedCents,
        earningsCents,
        totalCents: depositedCents + earningsCents,
        pendingWithdrawalCents: 0,
        frozen,
        frozenAt: frozen ? CREATED_AT : null,
        autoPayUntil: null,
    };
};
export const walletTotal = (): number => wallet.totalCents;

/** Takes a guaranteed prize from the wallet, or refuses to publish the event. */
const payGuarantee = ({ hosting, prizeFunding, guaranteeCents }: SavedDraftFields) => {
    if (hosting !== 'hosted' || prizeFunding !== 'guaranteed' || !guaranteeCents) return;
    if (wallet.frozen) {
        throw apiError(
            409,
            "Your wallet is frozen after a disputed deposit, so it can't pay guaranteed prizes. Contact uSync support.",
        );
    }
    if (wallet.totalCents < guaranteeCents) {
        throw apiError(
            409,
            `Sign-ups open once your ${formatMoney(guaranteeCents)} guaranteed prize is paid in, and your wallet doesn't have enough. Add funds, then open sign-ups.`,
        );
    }
    haveWallet({ depositedCents: wallet.totalCents - guaranteeCents });
};

const draftEvent = (id: string, form: SavedDraftFields): DraftEvent => ({
    id,
    form,
    createdAt: CREATED_AT,
    updatedAt: lastEdits.get(id) ?? CREATED_AT,
});

const notFound = () => apiError(404, 'Draft event not found.');

const withoutNulls = (form: SavedDraftFields): SavedDraftFields =>
    Object.fromEntries(Object.entries(form).filter(([, value]) => value !== null));

/** Another address loses the match picked for the old one, and keeps its timezone. */
const withoutOldMatch = (saved: SavedDraftFields, { address }: DraftFields): SavedDraftFields =>
    address === undefined || address === saved.address || !saved.addressMatch
        ? saved
        : { ...saved, addressMatch: null, timezone: saved.addressMatch.timezone };

const search = async (address: string) => {
    searches.push(address);
    throwPlannedFailure('post', SEARCH);
    return { data: { matches: places } };
};

/** Saves the match, and keeps the start's local time in its timezone. */
const pickAddress = async (path: string, pick: AddressPick) => {
    picks.push(pick);
    await heldPicks;
    throwPlannedFailure('put', path);
    const id = draftIdIn(path.replace(ADDRESS, ''));
    const saved = drafts.get(id);
    if (!saved) throw notFound();
    const place = places.find(({ reference }) => reference === pick.reference);
    if (!place) throw apiError(422, MATCH_GONE);
    const { reference: _notSaved, ...match } = place;
    const before = saved.addressMatch?.timezone ?? saved.timezone;
    const startsAt =
        saved.startsAt && before ? startAt(localStartIn(saved.startsAt, before), place.timezone) : saved.startsAt;
    const form = withoutNulls({
        ...saved,
        address: pick.address,
        addressMatch: { ...match, latitude: 39.76, longitude: -84.19 },
        city: null,
        state: null,
        timezone: null,
        startsAt: startsAt ?? null,
    });
    drafts.set(id, form);
    return { data: draftEvent(id, form) };
};

const HOSTED_PATH = /^\/brackets\/([^/]+)$/;
const HOSTED_ADDRESS_PATH = /^\/events\/([^/]+)\/address$/;

const fullEventAt = (pattern: RegExp, path: string) => {
    const full = fullEvents.get(pattern.exec(path)?.[1] ?? '');
    if (!full) throw apiError(404, 'Event not found.');
    return full;
};

const saveHostedDetails = async (path: string, sent: HostedDetails) => {
    detailSaves.push(sent);
    await heldSaves;
    throwPlannedFailure('patch', path);
    const full = fullEventAt(HOSTED_PATH, path);
    if (sent.name === null) throw publishRefused({ field: 'name', message: 'Give the event a name.' });
    const event: HostedEvent = {
        ...full.event,
        name: sent.name ?? full.event.name,
        description: sent.description ?? full.event.description,
    };
    fullEvents.set(event.id, { ...full, event });
    return { data: event };
};

/** Moves a hosted LAN to the match, at the same local time there. */
const moveHostedLan = async (path: string, pick: AddressPick) => {
    picks.push(pick);
    await heldPicks;
    throwPlannedFailure('put', path);
    const { event } = fullEventAt(HOSTED_ADDRESS_PATH, path);
    const match = places.find(({ reference }) => reference === pick.reference);
    if (!match) throw publishRefused({ field: 'reference', message: MATCH_GONE });
    const startsAt = event.timezone
        ? startAt(localStartIn(event.startsAt, event.timezone), match.timezone)
        : event.startsAt;
    const moved = { ...event, startsAt, timezone: match.timezone, venue: `${match.city}, ${match.state}` };
    fullEvents.set(event.id, { event: moved, address: pick.address, matchedAddress: match.address });
    return { data: { address: pick.address, matchedAddress: match.address } };
};

/** Browsers can know a timezone the API doesn't. It refuses to save these, along with any that isn't one at all. */
export const haveUnknownTimezones = (...timezones: string[]) => {
    unknownTimezones = timezones;
};
const isTimezone = (name: string): boolean => {
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: name });
        return !unknownTimezones.includes(name);
    } catch {
        return false;
    }
};

const save = async (method: Method, path: string, body: DraftFields, id: string) => {
    requests.push({ method, path, body });
    await heldSaves;
    const error = saveErrors.shift();
    if (error) throw error;
    if (body.timezone && !isTimezone(body.timezone)) {
        throw fieldRefused('timezone', 'Pick a timezone, such as America/New_York.');
    }
    const saved = method === 'post' ? {} : drafts.get(id);
    if (!saved) throw notFound();
    const form = withoutNulls({ ...withoutOldMatch(saved, body), ...body });
    drafts.set(id, form);
    return { data: draftEvent(id, form) };
};

const LISTING_PATH = /^\/events\/([^/]+)(\/listing)?$/;

const listingAt = (path: string): ListingToEdit => {
    const listing = listings.get(LISTING_PATH.exec(path)?.[1] ?? '');
    if (!listing) throw apiError(404, 'Event not found.');
    return listing;
};

/** What a new place makes of a LAN: a match's own city, state and timezone, and the same local start. */
const movedTo = (listing: ListingToEdit, { reference, startsAt, ...changes }: ListingChanges) => {
    const match = places.find((place) => place.reference === reference);
    if (reference && !match) throw publishRefused({ field: 'reference', message: MATCH_GONE });
    const { city, state, timezone } = { ...listing, ...changes, ...match };
    const keptStart =
        listing.startsAt && listing.timezone && timezone
            ? startAt(localStartIn(listing.startsAt, listing.timezone), timezone)
            : listing.startsAt;
    return {
        city,
        state,
        timezone,
        location: city && state ? `${city}, ${state}` : listing.location,
        matchedAddress: match?.address ?? (changes.address ? null : listing.matchedAddress),
        startsAt: startsAt === undefined ? keptStart : startsAt,
    };
};

// The API stores nothing as an empty text or list for some fields.
const saveListing = async (path: string, sent: ListingChanges) => {
    listingSaves.push(sent);
    await heldSaves;
    throwPlannedFailure('patch', path);
    const listing = listingAt(path);
    const { reference: _notStored, ...changes } = sent;
    const isInPerson = listing.eventType === 'lan' || listing.eventType === 'convention';
    listings.set(listing.id, {
        ...listing,
        ...changes,
        ...(isInPerson ? movedTo(listing, sent) : {}),
        description: changes.description === undefined ? listing.description : (changes.description ?? ''),
        details: changes.details === undefined ? listing.details : (changes.details ?? []),
        feeDetails: changes.feeDetails === undefined ? listing.feeDetails : (changes.feeDetails ?? []),
        regions: changes.regions === undefined ? listing.regions : (changes.regions ?? []),
        skills: changes.skills === undefined ? listing.skills : (changes.skills ?? []),
        seasons: changes.seasons === undefined ? listing.seasons : (changes.seasons ?? []),
        prizeCents: changes.prizeCents === undefined ? listing.prizeCents : changes.prizeCents || null,
        verified: changes.verified ?? listing.verified,
    });
    return { data: { id: listing.id, hosting: 'listed', path: listing.path } };
};

const CONVERSION = '/conversion';
const CONVERT = '/convert';

const rowWithAnswers = (listing: ListingToEdit) => ({
    ...listingRow(listing),
    canConvert: conversionStarts.has(listing.id),
});

const conversionStart = (path: string): ConversionStart => {
    const start = conversionStarts.get(path.split('/')[2]);
    if (!start) throw apiError(404, 'Event not found.');
    return start;
};

/** Takes the guarantee and turns the event into a hosted one, or leaves it listed. */
const convert = async (path: string, form: ConversionForm): Promise<{ data: ConvertedEvent }> => {
    conversions.push(form);
    await heldSaves;
    throwPlannedFailure('post', path);
    const listing = listingAt(path.replace(CONVERT, ''));
    payGuarantee({ ...form, hosting: 'hosted' });
    listings.delete(listing.id);
    conversionStarts.delete(listing.id);
    return { data: { id: listing.id, hosting: 'hosted', path: listing.path, bracketPublicId: 'bracket-1' } };
};

export const DEFAULT_PROFILE = '/users/me/default-profile';
const NAVBAR_LISTS = ['/notifications', '/chats', '/teams/invites/me', '/brackets/admin-invites'];
const PROFILES = '/users/profiles/';
const PROBLEMS = '/problems';
const PUBLISH = '/publish';
const ADDRESS = '/address';
const SEARCH = '/addresses/search';
const MATCH_GONE = "That address can't be found any more. Search for it again.";

/** What the API says about an event without an entry fee. */
export const NO_ENTRY_FEE = "Add the entry fee per player, or 0 if it's free.";

const problemsWith = (form: SavedDraftFields): DraftProblems => {
    const { errors = [], refusals = [] } = findProblems(form);
    const hasNoFee = form.hosting === 'hosted' && typeof form.entryFeeCents !== 'number';
    return { errors: hasNoFee ? [...errors, { field: 'entryFeeCents', message: NO_ENTRY_FEE }] : errors, refusals };
};

const publish = async (path: string): Promise<{ data: PublishedDraft }> => {
    requests.push({ method: 'post', path });
    await heldSaves;
    const error = publishErrors.shift();
    if (error) throw error;
    const id = draftIdIn(path.replace(PUBLISH, ''));
    const form = drafts.get(id);
    if (!form) throw notFound();
    const { errors, refusals } = problemsWith(form);
    if (refusals.length > 0) throw apiError(403, refusals[0]);
    if (errors.length > 0) throw publishRefused(...errors);
    payGuarantee(form);
    drafts.delete(id);
    if (form.hosting === 'hosted') {
        return { data: { id, hosting: 'hosted', path: '/friday-cup', bracketPublicId: 'bracket-1' } };
    }
    return { data: { id, hosting: 'listed', path: '/friday-cup', bracketPublicId: null } };
};

const draftIdIn = (path: string): string => path.replace('/event-drafts/', '');

const throwPlannedFailure = (method: PlannedFailure, path: string) => {
    const error = failures.get(`${method} ${path}`);
    failures.delete(`${method} ${path}`);
    if (error) throw error;
};

const IMAGE_PATH = /^\/(event-drafts|events)\/([^/]+)\/images\/(banner|header)$/;

/** Where an uploaded image is, by the name of its file. */
export const imageUrl = (file: string) => `https://images.test/${file}`;

/** A published event's images. A hosted one's own Header Image isn't the shown one, as its host isn't verified. */
const changeEventImage = (id: string, change: Partial<OwnImages>): { data: OwnImages } => {
    const listing = listings.get(id);
    if (listing) {
        const changed = { ...listing, ...change };
        listings.set(id, changed);
        return { data: { bannerImg: changed.bannerImg, headerImg: changed.headerImg } };
    }
    const full = fullEvents.get(id);
    if (!full?.event.ownImages) throw apiError(404, 'Event not found.');
    const ownImages = { ...full.event.ownImages, ...change };
    fullEvents.set(id, { ...full, event: { ...full.event, ownImages } });
    return { data: ownImages };
};

const changeImage = async (method: 'put' | 'delete', path: string, file: File | null) => {
    const [, kind, id, image] = IMAGE_PATH.exec(path) ?? [];
    if (!id) throw new Error(`unexpected ${method} ${path}`);
    imageChanges.push({ path, file: file?.name ?? null });
    await heldSaves;
    throwPlannedFailure(method, path);
    const field = image === 'banner' ? 'bannerImg' : 'headerImg';
    if (kind === 'events') return changeEventImage(id, { [field]: file ? imageUrl(file.name) : null });
    const saved = drafts.get(id);
    if (!saved) throw notFound();
    const form = { ...saved, [field]: file ? imageUrl(file.name) : undefined };
    drafts.set(id, form);
    const images: OwnImages = { bannerImg: form.bannerImg ?? null, headerImg: form.headerImg ?? null };
    return { data: images };
};

const me = () => ({ default_profile: account.profiles[0], profiles: account.profiles });

const switchTo = async (type: ProfileType) => {
    switches.push(type);
    await heldSwitches;
    throwPlannedFailure('patch', DEFAULT_PROFILE);
    const profile = account.profiles.find((own) => own.type === type);
    if (!profile) throw apiError(404, 'Profile not found.');
    account = { profiles: [profile, ...account.profiles.filter((own) => own !== profile)] };
    return { data: me() };
};

const fakeClient = {
    get: async (path: string, { params }: { params?: { q?: string } } = {}) => {
        requests.push({ method: 'get', path });
        throwPlannedFailure('get', path);
        if (path === '/users/me') {
            if (account.error) throw account.error;
            return { data: me() };
        }
        if (path === '/teams/players/search') {
            const found = players.filter(({ username }) =>
                username.toLowerCase().includes(params?.q?.toLowerCase() ?? ''),
            );
            return { data: found };
        }
        if (path.startsWith(PROFILES)) {
            lookUps.push(path.replace(PROFILES, ''));
            const player = players.find(({ public_id }) => path === `${PROFILES}${public_id}`);
            if (!player) throw apiError(404, 'Profile not found.');
            return { data: player };
        }
        // The navbar's bell and chats, on a test of the whole site.
        if (NAVBAR_LISTS.includes(path)) return { data: [] };
        if (path === '/wallet') return { data: wallet };
        if (path === '/brackets/meta') return { data: bracketMeta };
        if (path.endsWith(PROBLEMS)) {
            const form = drafts.get(draftIdIn(path.replace(PROBLEMS, '')));
            if (!form) throw notFound();
            return { data: problemsWith(form) };
        }
        if (path === '/brackets/hosting') return { data: page(hostedEvents) };
        if (path === '/brackets/entered') return { data: page([]) };
        if (path === '/events/listed')
            return { data: { events: [...listings.values()].map(rowWithAnswers), nextCursor: null } };
        if (path.endsWith(CONVERSION)) return { data: conversionStart(path) };
        if (path.endsWith('/listing')) return { data: listingAt(path) };
        const tournament = tournamentPages.get(path);
        if (tournament) return { data: tournament };
        const [, , eventId] = path.split('/');
        const full = fullEvents.get(eventId);
        if (path === `/brackets/${eventId}`) {
            if (!full) throw apiError(404, 'Event not found.');
            return { data: full.event };
        }
        if (path === `/events/${eventId}${ADDRESS}`) {
            if (!full?.event.canManage) throw apiError(404, 'Event not found.');
            return { data: { address: full.address, matchedAddress: full.matchedAddress } };
        }
        if (path === '/event-drafts') {
            const newestEditFirst = [...drafts]
                .map(([id, form]) => draftEvent(id, form))
                .sort((one, other) => other.updatedAt.localeCompare(one.updatedAt));
            return { data: newestEditFirst };
        }
        if (path.startsWith('/event-drafts/')) {
            if (!draftIdIn(path).startsWith('draft-')) {
                throw apiError(422, [
                    { type: 'uuid_parsing', loc: ['path', 'draft_id'], msg: 'Input should be a valid UUID' },
                ]);
            }
            const form = drafts.get(draftIdIn(path));
            if (!form) throw notFound();
            return { data: draftEvent(draftIdIn(path), form) };
        }
        throw new Error(`unexpected GET ${path}`);
    },
    post: async (path: string, body: DraftFields = {}) => {
        if (path === SEARCH) return search(body.address ?? '');
        if (path.endsWith(PUBLISH)) return publish(path);
        if (path.endsWith(CONVERT)) return convert(path, body);
        if (path !== '/event-drafts') throw new Error(`unexpected POST ${path}`);
        return save('post', path, body, `draft-${drafts.size + 1}`);
    },
    patch: async (path: string, body: DraftFields | ListingChanges | { type: ProfileType }) => {
        if ('type' in body) return switchTo(body.type);
        if (HOSTED_PATH.test(path)) return saveHostedDetails(path, body);
        return LISTING_PATH.test(path) ? saveListing(path, body) : save('patch', path, body, draftIdIn(path));
    },
    put: async (path: string, body: AddressPick | FormData) => {
        if (!(body instanceof FormData)) {
            if (!path.endsWith(ADDRESS)) throw new Error(`unexpected PUT ${path}`);
            return HOSTED_ADDRESS_PATH.test(path) ? moveHostedLan(path, body) : pickAddress(path, body);
        }
        const file = body.get('file');
        if (!(file instanceof File)) throw new Error(`no file in PUT ${path}`);
        return changeImage('put', path, file);
    },
    delete: async (path: string) => {
        if (IMAGE_PATH.test(path)) return changeImage('delete', path, null);
        throwPlannedFailure('delete', path);
        if (!drafts.delete(draftIdIn(path))) throw notFound();
        return { data: null };
    },
};

export default fakeClient;
