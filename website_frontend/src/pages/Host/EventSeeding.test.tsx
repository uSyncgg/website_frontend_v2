import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ManageEvent } from './ManageEvent';
import { EventSeeding } from './EventSeeding';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, builtMatch, apiGetFrom } from 'test/bracketFixtures';

// Saving a hosted event's draft closes its sign-ups (#263), so while they're open the seeding page
// saves only once the host confirms.

jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: null, profiles: [] }),
    useAuth: () => ({ session: null }),
}));
jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const get = apiClient.get as jest.Mock;
const put = apiClient.put as jest.Mock;
const post = apiClient.post as jest.Mock;

// jsdom has no ResizeObserver, which the drawn bracket uses to size itself.
class NoResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeAll(() => {
    globalThis.ResizeObserver = NoResizeObserver;
});

const CONFIRM = 'Saving the draft closes sign-ups and tells entrants. Continue?';

const draftOf = (seeds: string[]) => ({
    status: 'draft',
    format: 'single_elim',
    seeds,
    built: {
        rounds: [
            [builtMatch('r0m0', 0, 0, seeds[0], seeds[3]), builtMatch('r0m1', 0, 1, seeds[1], seeds[2])],
            [builtMatch('r1m0', 1, 0, null, null)],
        ],
        champion: null,
        placements: null,
        progress: { done: 0, total: 3 },
    },
    matches: {},
});

// The host's view of their event with four signed-up players. The event store outlives each test,
// so each test uses its own event id.
const hostedEvent = (id: string, overrides: Record<string, unknown> = {}) =>
    bracketEvent({
        id,
        canManage: true,
        isEventOwner: true,
        viewerEntrantId: null,
        viewerCanAct: false,
        entrants: [
            bracketEntrant('e1', 'Alpha'),
            bracketEntrant('e2', 'Bravo'),
            bracketEntrant('e3', 'Charlie'),
            bracketEntrant('e4', 'Delta'),
        ],
        ...overrides,
    });

// Saving the draft comes back as the server has it: Seeding, sign-ups closed.
const serve = (event: ReturnType<typeof hostedEvent>) => {
    get.mockImplementation(
        apiGetFrom({ [`/brackets/${event.id}`]: event, '/brackets/meta': { games: [], formats: [] } }),
    );
    put.mockImplementation((_path: string, body: { seeds: string[] }) =>
        Promise.resolve({
            data: { ...event, stage: 'seeding', registrationOpen: false, bracket: draftOf(body.seeds) },
        }),
    );
};

const renderSeeding = (id: string) =>
    render(
        <MemoryRouter initialEntries={[`/host/events/${id}/seeding`]}>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route path="seeding" element={<EventSeeding />} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );

// Long enough for the seeding page's debounced save to have fired, had it been going to.
const afterTheSaveDelay = () => new Promise((resolve) => setTimeout(resolve, 600));

beforeEach(() => {
    get.mockReset();
    put.mockReset();
    post.mockReset();
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe('Saving the draft while sign-ups are open', () => {
    it("doesn't save the draft just from opening the page", async () => {
        serve(hostedEvent('evt-open-visit'));
        const confirm = jest.spyOn(window, 'confirm');

        renderSeeding('evt-open-visit');
        await screen.findByRole('heading', { name: 'Bracket preview' });
        await afterTheSaveDelay();

        expect(put).not.toHaveBeenCalled();
        expect(confirm).not.toHaveBeenCalled();
    });

    it('saves nothing when the host cancels the confirm', async () => {
        serve(hostedEvent('evt-open-cancel'));
        const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
        renderSeeding('evt-open-cancel');

        fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));
        await afterTheSaveDelay();

        expect(confirm).toHaveBeenCalledWith(CONFIRM);
        expect(put).not.toHaveBeenCalled();
    });

    it('saves the draft once the host confirms', async () => {
        serve(hostedEvent('evt-open-save'));
        jest.spyOn(window, 'confirm').mockReturnValue(true);
        renderSeeding('evt-open-save');

        fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));

        await waitFor(() =>
            expect(put).toHaveBeenCalledWith('/brackets/evt-open-save/bracket', { seeds: ['e1', 'e2', 'e3', 'e4'] }),
        );
        expect(await screen.findByText('No byes - the field fills the bracket.')).toBeInTheDocument();
    });

    it("doesn't publish when the host cancels saving the draft first", async () => {
        serve(hostedEvent('evt-open-publish'));
        jest.spyOn(window, 'confirm').mockReturnValue(false);
        renderSeeding('evt-open-publish');

        fireEvent.click(await screen.findByRole('button', { name: 'Publish bracket' }));
        await afterTheSaveDelay();

        expect(put).not.toHaveBeenCalled();
        expect(post).not.toHaveBeenCalled();
    });
});

describe('Saving the draft once sign-ups are closed', () => {
    it('saves the draft without asking', async () => {
        serve(hostedEvent('evt-closed', { stage: 'seeding', registrationOpen: false }));
        const confirm = jest.spyOn(window, 'confirm');

        renderSeeding('evt-closed');

        await waitFor(() =>
            expect(put).toHaveBeenCalledWith('/brackets/evt-closed/bracket', { seeds: ['e1', 'e2', 'e3', 'e4'] }),
        );
        expect(confirm).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'Save draft' })).toBeNull();
    });
});
