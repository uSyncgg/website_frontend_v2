import type {
    DraftEvent,
    DraftFields,
    DraftProblems,
    OwnImages,
    PublishedDraft,
    SavedDraftFields,
} from 'services/eventDrafts';
import type { BracketMeta } from 'services/brackets';
import type { FieldError } from 'utils/apiError';
import type { OwnProfileSummary } from 'utils/profiles';
import { bracketSummary, page } from './bracketFixtures';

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

type Account = { profiles: OwnProfileSummary[]; error?: ApiError };
type Method = 'get' | 'post' | 'patch';
type PlannedFailure = 'get' | 'put' | 'delete';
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
            rulesets: [],
        },
        { key: 'halo', name: 'Halo', titles: [], modes: [], rulesets: [] },
    ],
    formats: [],
};

type FindProblems = (form: SavedDraftFields) => Partial<DraftProblems>;

let account: Account;
let drafts: Map<string, SavedDraftFields>;
let lastEdits: Map<string, string>;
let hostedEvents: ReturnType<typeof bracketSummary>[];
let failures: Map<string, ApiError>;
let requests: SentRequest[];
let saveErrors: ApiError[];
let heldSaves: Promise<void>;
let findProblems: FindProblems;
let publishErrors: ApiError[];
let imageChanges: ImageChange[];

beforeEach(() => {
    account = { profiles: [hostProfile] };
    drafts = new Map();
    lastEdits = new Map();
    hostedEvents = [];
    failures = new Map();
    requests = [];
    saveErrors = [];
    heldSaves = Promise.resolve();
    findProblems = () => ({});
    publishErrors = [];
    imageChanges = [];
});

const CREATED_AT = '2027-01-01T12:00:00Z';

export const signInAs = (next: Account) => {
    account = next;
};
export const haveDraft = (id: string, form: SavedDraftFields, lastEdit = CREATED_AT) => {
    drafts.set(id, form);
    lastEdits.set(id, lastEdit);
};
export const haveHostedEvents = (...events: ReturnType<typeof bracketSummary>[]) => {
    hostedEvents = events;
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
export const holdSaves = (): (() => void) => {
    let release = () => {};
    heldSaves = new Promise((resolve) => {
        release = resolve;
    });
    return () => release();
};

const draftEvent = (id: string, form: SavedDraftFields): DraftEvent => ({
    id,
    form,
    createdAt: CREATED_AT,
    updatedAt: lastEdits.get(id) ?? CREATED_AT,
});

const notFound = () => apiError(404, 'Draft event not found.');

const save = async (method: Method, path: string, body: DraftFields, id: string) => {
    requests.push({ method, path, body });
    await heldSaves;
    const error = saveErrors.shift();
    if (error) throw error;
    const saved = method === 'post' ? {} : drafts.get(id);
    if (!saved) throw notFound();
    const form = Object.fromEntries(Object.entries({ ...saved, ...body }).filter(([, value]) => value !== null));
    drafts.set(id, form);
    return { data: draftEvent(id, form) };
};

const PROBLEMS = '/problems';
const PUBLISH = '/publish';

const problemsWith = (form: SavedDraftFields): DraftProblems => ({ errors: [], refusals: [], ...findProblems(form) });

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
    drafts.delete(id);
    return { data: { id, hosting: 'listed', path: '/friday-cup', bracketPublicId: null } };
};

const draftIdIn = (path: string): string => path.replace('/event-drafts/', '');

const throwPlannedFailure = (method: PlannedFailure, path: string) => {
    const error = failures.get(`${method} ${path}`);
    failures.delete(`${method} ${path}`);
    if (error) throw error;
};

const IMAGE_PATH = /^\/event-drafts\/([^/]+)\/images\/(banner|header)$/;

/** Where an uploaded image is, by the name of its file. */
export const imageUrl = (file: string) => `https://images.test/${file}`;

const changeImage = async (method: 'put' | 'delete', path: string, file: File | null) => {
    const [, id, image] = IMAGE_PATH.exec(path) ?? [];
    if (!id) throw new Error(`unexpected ${method} ${path}`);
    imageChanges.push({ path, file: file?.name ?? null });
    await heldSaves;
    throwPlannedFailure(method, path);
    const saved = drafts.get(id);
    if (!saved) throw notFound();
    const field = image === 'banner' ? 'bannerImg' : 'headerImg';
    const form = { ...saved, [field]: file ? imageUrl(file.name) : undefined };
    drafts.set(id, form);
    const images: OwnImages = { bannerImg: form.bannerImg ?? null, headerImg: form.headerImg ?? null };
    return { data: images };
};

const fakeClient = {
    get: async (path: string) => {
        requests.push({ method: 'get', path });
        throwPlannedFailure('get', path);
        if (path === '/users/me') {
            if (account.error) throw account.error;
            return { data: { default_profile: account.profiles[0], profiles: account.profiles } };
        }
        if (path === '/brackets/meta') return { data: bracketMeta };
        if (path.endsWith(PROBLEMS)) {
            const form = drafts.get(draftIdIn(path.replace(PROBLEMS, '')));
            if (!form) throw notFound();
            return { data: problemsWith(form) };
        }
        if (path === '/brackets/hosting') return { data: page(hostedEvents) };
        if (path === '/brackets/entered') return { data: page([]) };
        if (path === '/events/listed') return { data: { events: [], nextCursor: null } };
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
        if (path.endsWith(PUBLISH)) return publish(path);
        if (path !== '/event-drafts') throw new Error(`unexpected POST ${path}`);
        return save('post', path, body, `draft-${drafts.size + 1}`);
    },
    patch: (path: string, body: DraftFields) => save('patch', path, body, draftIdIn(path)),
    put: async (path: string, body: FormData) => {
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
