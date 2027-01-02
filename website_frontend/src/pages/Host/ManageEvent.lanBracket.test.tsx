import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import apiClient from 'services/apiClient';
import type { HostedEvent } from 'services/brackets';
import { apiGetFrom } from 'test/bracketFixtures';
import { apiError } from 'test/fakeEventApi';
import { eventAdmin, hostedEvent } from 'test/hostedEvent';
import 'test/noResizeObserver';
import { renderPages } from 'test/renderPages';
import type { ApiResponse, ApiSchema } from 'types/api';
import { EventBracket } from './EventBracket';
import { EventEntrants } from './EventEntrants';
import { EventOverview, ManageEvent } from './ManageEvent';

// The owner of a listed LAN and its event admins run its bracket from the manage page, without uSync staff (#352).

jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const get = jest.mocked(apiClient.get);
const post = jest.mocked(apiClient.post);
const patch = jest.mocked(apiClient.patch);
const remove = jest.mocked(apiClient.delete);

const ace: ApiSchema<'OwnProfileSummary'> = {
    type: 'host',
    username: 'Ace',
    public_id: 'ace',
    bracket_hosting: true,
};
const me: ApiResponse<'/users/me', 'get'> = { verified: false, default_profile: ace, profiles: [ace] };

type Role = Pick<HostedEvent, 'isEventOwner' | 'admins'>;
const OWNER: Role = { isEventOwner: true, admins: [] };
const EVENT_ADMIN: Role = { isEventOwner: false, admins: [eventAdmin('Ace', 'accepted')] };
const STAFF: Role = { isEventOwner: false, admins: [] };
const runners: [string, Role][] = [
    ['its owner', OWNER],
    ['an event admin', EVENT_ADMIN],
];

type Bracket = NonNullable<HostedEvent['bracket']>;
const MATCH: Bracket['matches'][string] = {
    state: 'ready',
    reportedBy: [],
    reports: {},
    issues: [],
    canAct: false,
    canReport: false,
    canReportNoShow: false,
    canDispute: false,
    noShowUnlocksAt: null,
    disputeClosesAt: null,
    chatId: null,
};

type BuiltMatch = Bracket['built']['rounds'][number][number];
const READY: BuiltMatch = {
    id: 'r0m0',
    round: 0,
    slot: 0,
    a: 'n1',
    b: 'n2',
    status: 'ready',
    winner: null,
    loser: null,
    bestOf: 3,
    locked: false,
    ruled: false,
    matchId: 'match-1',
    readyAt: '2030-01-01T18:00:00Z',
    completedAt: null,
};
const PLAYED: BuiltMatch = {
    ...READY,
    id: 'g0r0m0',
    group: 0,
    a: 'n1',
    b: 'n2',
    status: 'complete',
    forfeit: false,
    winner: 'n1',
    loser: 'n2',
    scoreA: 2,
    scoreB: 0,
    completedAt: '2030-01-01T19:00:00Z',
};

const publishedBracket = (state: 'ready' | 'complete' = 'ready'): Bracket => ({
    status: 'published',
    format: 'single_elim',
    seeds: ['n1', 'n2'],
    built: {
        rounds: [[READY]],
        champion: null,
        placements: null,
        progress: { done: 0, total: 1 },
    },
    matches: { r0m0: { ...MATCH, state } },
    playoff: null,
});

// The event store outlives each test, so each one has its own event id.
let eventCount = 0;
const lanBracket = (overrides: Partial<HostedEvent> = {}): HostedEvent => {
    eventCount += 1;
    return hostedEvent({
        id: `evt-lan-${eventCount}`,
        name: 'Friday LAN',
        eventType: 'lan',
        format: 'single_elim',
        listedLan: true,
        stage: 'seeding',
        bracket: null,
        ...OWNER,
        ...overrides,
    });
};

const alpha: ApiSchema<'LanEntrantOut'> = {
    id: 'n1',
    source: 'pass_order',
    name: 'Alpha',
    purchased_name: 'Alpha Gaming',
    gamertags: ['Ace', 'Bolt'],
    excluded: false,
};
const bravo: ApiSchema<'LanEntrantOut'> = {
    id: 'n2',
    source: 'hand_added',
    name: 'Bravo',
    purchased_name: null,
    gamertags: [],
    excluded: false,
};
const entrantList = (
    entrants: ApiSchema<'LanEntrantOut'>[],
    overrides: Partial<ApiSchema<'LanEntrantsOut'>> = {},
): ApiSchema<'LanEntrantsOut'> => ({
    status: 'draft',
    team_size: 2,
    entrants,
    possible_duplicates: [],
    ...overrides,
});

const openTab = async (
    event: HostedEvent,
    tab: '' | '/entrants' | '/bracket',
    answers: Record<string, unknown> = {},
) => {
    get.mockImplementation(
        apiGetFrom({
            '/users/me': me,
            '/brackets/meta': { games: [], formats: [] },
            [`/brackets/${event.id}`]: event,
            [`/brackets/${event.id}/decisions`]: [],
            ...answers,
        }),
    );
    renderPages(
        <CurrentUserProvider>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route index element={<EventOverview />} />
                    <Route path="entrants" element={<EventEntrants />} />
                    <Route path="bracket" element={<EventBracket />} />
                </Route>
                <Route path="/dashboard" element={<p>Left the bracket</p>} />
            </Routes>
        </CurrentUserProvider>,
        [`/host/events/${event.id}${tab}`],
    );
    await screen.findByRole('heading', { level: 1, name: 'Friday LAN' });
};

const openEntrants = async (event: HostedEvent, list: ApiSchema<'LanEntrantsOut'>) => {
    await openTab(event, '/entrants', { [`/brackets/${event.id}/lan-entrants`]: list });
    await screen.findByRole('table', { name: 'Entrants' });
};

const rowOf = (name: string) => {
    const row = screen
        .getAllByRole('row')
        .find((candidate) => within(candidate).queryByRole('rowheader')?.textContent?.startsWith(name));
    if (!row) throw new Error(`no row for ${name}`);
    return within(row);
};

beforeEach(() => {
    [get, post, patch, remove].forEach((method) => method.mockReset());
    jest.spyOn(window, 'confirm').mockReturnValue(true);
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("A listed LAN's entrants", () => {
    it.each(runners)('show %s each team, where it came from and possible duplicates', async (_who, role) => {
        const event = lanBracket(role);
        const left = { ...alpha, id: 'n3', name: 'Charlie', purchased_name: 'Charlie', excluded: true };
        await openEntrants(
            event,
            entrantList([alpha, bravo, left], {
                possible_duplicates: [{ entrant_id: 'n1', duplicate_of: 'Bravo' }],
            }),
        );

        expect(screen.getByRole('link', { name: /^Entrants/ })).toHaveAttribute(
            'href',
            `/host/events/${event.id}/entrants`,
        );
        expect(rowOf('Alpha').getByText('Bought as: Alpha Gaming')).toBeInTheDocument();
        expect(rowOf('Alpha').getByText('Possible duplicate of Bravo')).toBeInTheDocument();
        expect(rowOf('Alpha').getByText('Ace, Bolt')).toBeInTheDocument();
        expect(rowOf('Bravo').getByText('Added by hand')).toBeInTheDocument();
        expect(rowOf('Charlie').getByText('Excluded')).toBeInTheDocument();
    });

    it('can have a team added by hand', async () => {
        const event = lanBracket();
        await openEntrants(event, entrantList([alpha]));
        post.mockResolvedValue({ data: entrantList([alpha, bravo]) });

        const form = within(screen.getByRole('form', { name: 'Add a team' }));
        fireEvent.change(form.getByLabelText('Team name'), { target: { value: 'Bravo' } });
        fireEvent.click(form.getByRole('button', { name: 'Add team' }));

        expect(await screen.findByRole('rowheader', { name: 'Bravo' })).toBeInTheDocument();
        expect(post).toHaveBeenCalledWith(`/brackets/${event.id}/lan-entrants`, { name: 'Bravo', gamertags: [] });
    });

    it('can be renamed', async () => {
        const event = lanBracket(EVENT_ADMIN);
        await openEntrants(event, entrantList([alpha]));
        patch.mockResolvedValue({ data: entrantList([{ ...alpha, name: 'Alpha Esports' }]) });

        fireEvent.click(rowOf('Alpha').getByRole('button', { name: 'Edit' }));
        fireEvent.change(rowOf('Alpha').getByLabelText('Team name'), { target: { value: 'Alpha Esports' } });
        fireEvent.click(rowOf('Alpha').getByRole('button', { name: 'Save' }));

        expect(await screen.findByRole('rowheader', { name: /^Alpha Esports/ })).toBeInTheDocument();
        expect(patch).toHaveBeenCalledWith(`/brackets/${event.id}/lan-entrants/n1`, { name: 'Alpha Esports' });
    });

    it('can be left out and put back', async () => {
        const event = lanBracket();
        await openEntrants(event, entrantList([alpha]));
        patch.mockResolvedValueOnce({ data: entrantList([{ ...alpha, excluded: true }]) });
        patch.mockResolvedValueOnce({ data: entrantList([alpha]) });

        fireEvent.click(rowOf('Alpha').getByRole('button', { name: 'Exclude' }));
        fireEvent.click(await rowOf('Alpha').findByRole('button', { name: 'Include' }));

        expect(await rowOf('Alpha').findByRole('button', { name: 'Exclude' })).toBeInTheDocument();
        expect(patch.mock.calls).toEqual([
            [`/brackets/${event.id}/lan-entrants/n1`, { excluded: true }],
            [`/brackets/${event.id}/lan-entrants/n1`, { excluded: false }],
        ]);
    });

    it('can be removed when added by hand, and the rest of the manage page follows', async () => {
        const event = lanBracket();
        await openEntrants(event, entrantList([alpha, bravo]));
        remove.mockResolvedValue({ data: entrantList([alpha]) });
        const loads = () => get.mock.calls.filter(([path]) => path === `/brackets/${event.id}`).length;
        const before = loads();

        fireEvent.click(rowOf('Bravo').getByRole('button', { name: 'Remove' }));

        await waitFor(() => expect(screen.queryByRole('rowheader', { name: 'Bravo' })).toBeNull());
        expect(remove).toHaveBeenCalledWith(`/brackets/${event.id}/lan-entrants/n2`);
        // Seeding takes its teams from the event.
        await waitFor(() => expect(loads()).toBe(before + 1));
    });

    it("can't change once the bracket is published", async () => {
        const event = lanBracket({ stage: 'live', bracket: publishedBracket() });
        await openEntrants(event, entrantList([alpha, bravo], { status: 'published' }));

        expect(screen.getByText("The bracket is published, so its entrants can't change.")).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Edit|Exclude|Remove|Add team/ })).toBeNull();
    });
});

describe("A listed LAN's published bracket", () => {
    it.each(runners)('can be reset by %s until a match has a result', async (_who, role) => {
        const event = lanBracket({ ...role, stage: 'live', bracket: publishedBracket() });
        await openTab(event, '/bracket');
        remove.mockResolvedValue({ data: { ...event, stage: 'seeding', bracket: null } });

        fireEvent.click(await screen.findByRole('button', { name: 'Reset bracket' }));

        expect(await screen.findByRole('heading', { name: 'No bracket yet' })).toBeInTheDocument();
        expect(remove).toHaveBeenCalledWith(`/brackets/${event.id}/bracket/published`);
    });

    it("can't be reset with a result, and says what to do instead", async () => {
        await openTab(lanBracket({ stage: 'live', bracket: publishedBracket('complete') }), '/bracket');

        expect(await screen.findByRole('button', { name: 'Reset bracket' })).toBeDisabled();
        expect(
            screen.getByText(
                "A match already has a result, so the bracket can't be reset. To start over, the LAN's owner or uSync can delete it instead.",
            ),
        ).toBeInTheDocument();
    });

    it("shows the API's reason when it refuses", async () => {
        await openTab(lanBracket({ stage: 'live', bracket: publishedBracket() }), '/bracket');
        remove.mockRejectedValue(apiError(409, 'A match in this bracket already has a result or a report.'));

        fireEvent.click(await screen.findByRole('button', { name: 'Reset bracket' }));

        expect(
            await screen.findByText('A match in this bracket already has a result or a report.'),
        ).toBeInTheDocument();
    });

    it('asks for results to be entered here, as its teams report none', async () => {
        await openTab(lanBracket({ stage: 'live', bracket: publishedBracket() }), '/bracket');

        expect(await screen.findByText('Click any match to enter its result.')).toBeInTheDocument();
        expect(screen.queryByText(/Players report their own scores/)).toBeNull();
    });

    it("isn't reset from here when uSync hosts the event", async () => {
        await openTab(lanBracket({ listedLan: false, stage: 'live', bracket: publishedBracket() }), '/bracket');

        expect(await screen.findByText(/Players report their own scores/)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Reset bracket' })).toBeNull();
    });
});

describe("Deleting a listed LAN's bracket", () => {
    const question = () => jest.mocked(window.confirm).mock.calls[0]?.[0];
    const deleteButton = () => screen.queryByRole('button', { name: 'Delete bracket' });

    it("asks first and says its results will be lost, then goes back to the owner's events", async () => {
        const event = lanBracket({ stage: 'live', bracket: publishedBracket('complete'), canDelete: true });
        await openTab(event, '/bracket');
        remove.mockResolvedValue({ data: '' });

        fireEvent.click(await screen.findByRole('button', { name: 'Delete bracket' }));

        expect(await screen.findByText('Left the bracket')).toBeInTheDocument();
        expect(question()).toBe(
            "Delete this bracket? It has results, which will be lost. Its seeding, teams added by hand and event admins go too. The LAN, its passes and its pass orders stay. This can't be undone.",
        );
        expect(remove).toHaveBeenCalledWith(`/brackets/${event.id}`);
    });

    it('is offered before there is any seeding, with no results to lose', async () => {
        await openTab(lanBracket({ canDelete: true }), '/bracket');
        jest.mocked(window.confirm).mockReturnValue(false);

        fireEvent.click(await screen.findByRole('button', { name: 'Delete bracket' }));

        expect(question()).not.toMatch(/results/);
        expect(remove).not.toHaveBeenCalled();
    });

    it("shows the API's reason when it refuses", async () => {
        await openTab(lanBracket({ canDelete: true }), '/bracket');
        remove.mockRejectedValue(apiError(409, 'This event was cancelled.'));

        fireEvent.click(await screen.findByRole('button', { name: 'Delete bracket' }));

        expect(await screen.findByText('This event was cancelled.')).toBeInTheDocument();
        expect(deleteButton()).toBeEnabled();
    });

    it("isn't offered to an event admin, or for a hosted event", async () => {
        await openTab(lanBracket({ ...EVENT_ADMIN, canDelete: false }), '/bracket');
        expect(await screen.findByRole('heading', { name: 'No bracket yet' })).toBeInTheDocument();
        expect(deleteButton()).toBeNull();
        cleanup();

        await openTab(lanBracket({ listedLan: false, canDelete: true }), '/bracket');
        expect(await screen.findByRole('heading', { name: 'No bracket yet' })).toBeInTheDocument();
        expect(deleteButton()).toBeNull();
    });
});

describe("A listed LAN's playoff", () => {
    const groupsBracket = (playoff: NonNullable<Bracket['playoff']>): Bracket => ({
        ...publishedBracket(),
        format: 'groups_double_elim',
        built: {
            rounds: [],
            groups: [
                {
                    name: 'A',
                    entrants: ['n1', 'n2'],
                    rounds: [[PLAYED]],
                    standings: [],
                },
            ],
            champion: null,
            placements: null,
            progress: { done: 1, total: 1 },
        },
        matches: { g0r0m0: { ...MATCH, state: 'complete' } },
        playoff,
    });
    const groupsLan = (role: Role, playoff: NonNullable<Bracket['playoff']>) =>
        lanBracket({ ...role, format: 'groups_double_elim', stage: 'live', bracket: groupsBracket(playoff) });

    it.each(runners)('is previewed and built by %s', async (_who, role) => {
        const event = groupsLan(role, { built: false, resettable: false });
        const preview: ApiSchema<'StaffPlayoffPreviewOut'> = {
            groups: [],
            winners: ['n1'],
            losers: ['n2'],
            ties: [],
            rematches: [],
        };
        await openTab(event, '/bracket', { [`/brackets/${event.id}/bracket/playoff`]: preview });
        post.mockResolvedValue({ data: { ...event, bracket: groupsBracket({ built: true, resettable: true }) } });

        fireEvent.click(await screen.findByRole('button', { name: 'Build playoff bracket' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Confirm seeding' }));

        expect(await screen.findByRole('button', { name: 'Reset playoff bracket' })).toBeInTheDocument();
        expect(post).toHaveBeenCalledWith(`/brackets/${event.id}/bracket/playoff`, { winners: ['n1'], losers: ['n2'] });
    });

    it('can be reset', async () => {
        const event = groupsLan(EVENT_ADMIN, { built: true, resettable: true });
        await openTab(event, '/bracket');
        remove.mockResolvedValue({ data: { ...event, bracket: groupsBracket({ built: false, resettable: false }) } });

        fireEvent.click(await screen.findByRole('button', { name: 'Reset playoff bracket' }));

        expect(await screen.findByRole('button', { name: 'Build playoff bracket' })).toBeEnabled();
        expect(remove).toHaveBeenCalledWith(`/brackets/${event.id}/bracket/playoff`);
    });
});

describe("A listed LAN's event admins", () => {
    it('are invited by its owner from the manage page', async () => {
        await openTab(lanBracket(OWNER), '');

        expect(await screen.findByLabelText('Assign an admin')).toBeInTheDocument();
        expect(screen.getByText(/Admins can run the bracket like you/)).toBeInTheDocument();
    });

    it("aren't shown to uSync staff there", async () => {
        await openTab(lanBracket(STAFF), '');

        expect(await screen.findByText("You're managing this event as uSync staff.")).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Admins' })).toBeNull();
    });
});
