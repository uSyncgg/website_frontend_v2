import type { DraftEvent, DraftFields, SavedDraftFields } from 'services/eventDrafts';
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
export type SentRequest = { method: Method; path: string; body?: DraftFields };
export type ApiError = { response?: { status: number; data: { detail: unknown } } };

export const apiError = (status: number, detail: unknown): ApiError => ({ response: { status, data: { detail } } });
export const offline: ApiError = {};
/** What the API answers when a field's own type refuses its value. */
export const fieldRefused = (field: keyof DraftFields, message: string): ApiError =>
    apiError(422, [{ type: 'value_error', loc: ['body', field], msg: `Value error, ${message}` }]);

let account: Account;
let drafts: Map<string, SavedDraftFields>;
let lastEdits: Map<string, string>;
let hostedEvents: ReturnType<typeof bracketSummary>[];
let failures: Map<string, ApiError>;
let requests: SentRequest[];
let saveErrors: ApiError[];
let heldSaves: Promise<void>;

beforeEach(() => {
    account = { profiles: [hostProfile] };
    drafts = new Map();
    lastEdits = new Map();
    hostedEvents = [];
    failures = new Map();
    requests = [];
    saveErrors = [];
    heldSaves = Promise.resolve();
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
export const failNext = (method: 'get' | 'delete', path: string, error: ApiError) => {
    failures.set(`${method} ${path}`, error);
};
export const deleteDraft = (id: string) => {
    drafts.delete(id);
};
export const savedDraft = (id: string): SavedDraftFields | undefined => drafts.get(id);
/** Every create and save sent, refused ones too. */
export const savesSent = (): SentRequest[] => requests.filter(({ method }) => method !== 'get');
/** The next saves fail with these, one each. */
export const failSaves = (...errors: ApiError[]) => {
    saveErrors = errors;
};
/** Saves wait for the function this returns to be called. */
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

const draftIdIn = (path: string): string => path.replace('/event-drafts/', '');

const throwPlannedFailure = (method: 'get' | 'delete', path: string) => {
    const error = failures.get(`${method} ${path}`);
    failures.delete(`${method} ${path}`);
    if (error) throw error;
};

const fakeClient = {
    get: async (path: string) => {
        requests.push({ method: 'get', path });
        throwPlannedFailure('get', path);
        if (path === '/users/me') {
            if (account.error) throw account.error;
            return { data: { default_profile: account.profiles[0], profiles: account.profiles } };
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
    post: async (path: string, body: DraftFields) => {
        if (path !== '/event-drafts') throw new Error(`unexpected POST ${path}`);
        return save('post', path, body, `draft-${drafts.size + 1}`);
    },
    patch: (path: string, body: DraftFields) => save('patch', path, body, draftIdIn(path)),
    delete: async (path: string) => {
        throwPlannedFailure('delete', path);
        if (!drafts.delete(draftIdIn(path))) throw notFound();
        return { data: null };
    },
};

export default fakeClient;
