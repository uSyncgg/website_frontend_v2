import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ManageEvent, EventOverview } from './ManageEvent';
import { EventSeeding } from './EventSeeding';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, builtMatch, apiGetFrom } from 'test/bracketFixtures';

// uSync staff seed a listed LAN's bracket on the hosted manage pages, which offer them only what such a
// bracket uses: seeding, the bracket and the start time (#148).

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

// jsdom has no ResizeObserver, which the drawn bracket uses to size itself.
class NoResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeAll(() => {
    globalThis.ResizeObserver = NoResizeObserver;
});

const lanTeam = (id: string, name: string) =>
    bracketEntrant(id, name, { captain: '', teamId: null, teamName: null, gamertags: [] });

// The draft preview the server sends back for a seeding.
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

// GET /brackets/:id as staff load a listed LAN's draft bracket.
const listedEvent = (overrides: Record<string, unknown> = {}) =>
    bracketEvent({
        id: 'evt-lan',
        name: 'Basai Crown Series',
        eventType: 'lan',
        gameKey: 'halo',
        teamSize: '2v2',
        maxEntrants: null,
        registrationOpen: false,
        stage: 'seeding',
        listedLan: true,
        canManage: true,
        isHost: false,
        viewerEntrantId: null,
        viewerCanAct: false,
        entrants: [lanTeam('e1', 'Alpha'), lanTeam('e2', 'Bravo'), lanTeam('e3', 'Charlie'), lanTeam('e4', 'Delta')],
        bracket: draftOf(['e1', 'e2', 'e3', 'e4']),
        ...overrides,
    });

// Two rulesets on offer, so a hosted event's host could switch between them.
const bracketMeta = {
    games: [
        {
            key: 'halo',
            rulesets: [
                { key: 'hcs', name: 'HCS' },
                { key: 'casual', name: 'Casual' },
            ],
        },
    ],
    formats: [],
};

// The event store outlives each test, so a test that saves seeds uses its own event id.
const serve = (event: ReturnType<typeof listedEvent>) => {
    get.mockImplementation(apiGetFrom({ [`/brackets/${event.id}`]: event, '/brackets/meta': bracketMeta }));
    put.mockImplementation((_path: string, body: { seeds: string[] }) =>
        Promise.resolve({ data: { ...event, bracket: draftOf(body.seeds) } }),
    );
};

const renderAt = (path: string) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route index element={<EventOverview />} />
                    <Route path="seeding" element={<EventSeeding />} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );

const seedNames = () =>
    screen
        .getAllByRole('listitem')
        .filter((item) => item.draggable)
        .map((item) => within(item).getByText(/Alpha|Bravo|Charlie|Delta/).textContent);

beforeEach(() => {
    get.mockReset();
    put.mockReset();
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("Seeding a listed LAN's bracket", () => {
    it('loads for staff with the teams in their seeds and the bracket preview', async () => {
        serve(listedEvent());

        renderAt('/host/events/evt-lan/seeding');

        expect(await screen.findByRole('heading', { name: 'Bracket preview' })).toBeInTheDocument();
        expect(seedNames()).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta']);
        expect(screen.getByRole('button', { name: 'Publish bracket' })).toBeEnabled();
        expect(put).not.toHaveBeenCalled();
    });

    it('rerolls the seeds at random and saves them as the draft', async () => {
        serve(listedEvent({ id: 'evt-reroll' }));
        jest.spyOn(Math, 'random').mockReturnValue(0);
        renderAt('/host/events/evt-reroll/seeding');

        fireEvent.click(await screen.findByRole('button', { name: /Random/ }));

        expect(seedNames()).toEqual(['Bravo', 'Charlie', 'Delta', 'Alpha']);
        await waitFor(() =>
            expect(put).toHaveBeenCalledWith('/brackets/evt-reroll/bracket', { seeds: ['e2', 'e3', 'e4', 'e1'] }),
        );
    });

    it('moves a team to another seed by dragging it', async () => {
        serve(listedEvent({ id: 'evt-drag' }));
        renderAt('/host/events/evt-drag/seeding');
        await screen.findByRole('heading', { name: 'Bracket preview' });
        const seeds = screen.getAllByRole('listitem').filter((item) => item.draggable);

        fireEvent.dragStart(seeds[0]);
        fireEvent.dragOver(seeds[2]);
        fireEvent.drop(seeds[2]);

        expect(seedNames()).toEqual(['Bravo', 'Charlie', 'Alpha', 'Delta']);
        await waitFor(() =>
            expect(put).toHaveBeenCalledWith('/brackets/evt-drag/bracket', { seeds: ['e2', 'e3', 'e1', 'e4'] }),
        );
    });
});

const tabNames = async () => {
    const tabs = await screen.findByRole('navigation', { name: 'Manage event' });
    return within(tabs)
        .getAllByRole('link')
        .map((link) => link.textContent?.replace(/\d+$/, ''));
};

describe("Managing a listed LAN's bracket", () => {
    it('offers staff only the tabs a listed LAN bracket uses', async () => {
        serve(listedEvent());

        renderAt('/host/events/evt-lan');

        expect(await tabNames()).toEqual(['Overview', 'Seeding', 'Bracket']);
    });

    it('offers no sign-up, admin or ruleset changes, only a delayed start', async () => {
        serve(listedEvent());

        renderAt('/host/events/evt-lan');

        expect(await screen.findByRole('button', { name: /Delay start/ })).toBeEnabled();
        expect(screen.queryByRole('button', { name: /registration/i })).toBeNull();
        expect(screen.queryByRole('heading', { name: 'Admins' })).toBeNull();
        expect(screen.queryByText('Change ruleset')).toBeNull();
        expect(screen.queryByRole('link', { name: 'Review entrants' })).toBeNull();
    });

    const detailTerms = async () => {
        const details = await screen.findByRole('region', { name: 'Details' });
        return within(details)
            .getAllByRole('term')
            .map((term) => term.textContent);
    };

    it('shows staff only the details that apply to a listed LAN', async () => {
        serve(listedEvent({ restrictions: ['PC only'], minEntrants: 4, maxEntrants: 16, noShowMinutes: 10 }));

        renderAt('/host/events/evt-lan');

        expect(await detailTerms()).toEqual(['Type', 'Game', 'Format', 'Team size', 'Starts', 'Location']);
    });

    it("still shows a hosted event's restrictions, entry fee, prize, no-show timer and team limits", async () => {
        serve(listedEvent({ listedLan: false, isHost: true, stage: 'closed', bracket: null }));

        renderAt('/host/events/evt-lan');

        expect(await detailTerms()).toEqual(
            expect.arrayContaining([
                'Format',
                'Starts',
                'Restrictions',
                'Entry fee',
                'Prize',
                'No-show timer',
                'Max teams',
                'Min teams',
            ]),
        );
    });

    it('still offers a hosted event its host everything', async () => {
        serve(listedEvent({ listedLan: false, isHost: true, stage: 'closed', bracket: null }));

        renderAt('/host/events/evt-lan');

        expect(await tabNames()).toEqual(['Overview', 'Entrants', 'Seeding', 'Bracket', 'Queue']);
        expect(screen.getByRole('button', { name: 'Reopen registration' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Admins' })).toBeInTheDocument();
        expect(await screen.findByText('Change ruleset')).toBeInTheDocument();
    });
});
