import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import apiClient from 'services/apiClient';
import { clearWallet } from 'services/wallet';
import { apiGetFrom, bracketEntrant, bracketEvent, bracketSummary, builtMatch, page } from 'test/bracketFixtures';
import { EventBracket } from './EventBracket';
import { EventDashboard } from './EventDashboard';
import { EventEntrants } from './EventEntrants';
import { EventQueue } from './EventQueue';
import { EventSeeding } from './EventSeeding';
import { EventOverview, ManageEvent } from './ManageEvent';
import { MatchPage } from './MatchPage';
import { PublicBracket } from './PublicBracket';

const mockPlayer = { type: 'player', username: 'Ace', public_id: 'p-ace' };
jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: mockPlayer, profiles: [mockPlayer] }),
    useAuth: () => ({ session: { access_token: 'token' } }),
}));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

const get = jest.mocked(apiClient.get);
const post = jest.mocked(apiClient.post);

// jsdom has no ResizeObserver, which the drawn bracket uses to size itself.
class NoResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeAll(() => {
    globalThis.ResizeObserver = NoResizeObserver;
});

beforeEach(() => {
    get.mockReset();
    post.mockReset();
    clearWallet();
});

const Address = () => {
    const { pathname, search } = useLocation();
    return <output aria-label="Address">{`${pathname}${search}`}</output>;
};

const openAt = (address: string) =>
    render(
        <MemoryRouter initialEntries={[address]}>
            <Address />
            <Routes>
                <Route path="/dashboard" element={<EventDashboard />} />
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route index element={<EventOverview />} />
                    <Route path="entrants" element={<EventEntrants />} />
                    <Route path="seeding" element={<EventSeeding />} />
                    <Route path="bracket" element={<EventBracket />} />
                    <Route path="queue" element={<EventQueue />} />
                </Route>
                <Route path="/brackets/:eventId" element={<PublicBracket />} />
                <Route path="/brackets/:eventId/matches/:matchId" element={<MatchPage />} />
                <Route path="*" element={null} />
            </Routes>
        </MemoryRouter>,
    );

const address = () => screen.getByRole('status', { name: 'Address' });
const expectLink = async (name: string | RegExp, href: string) =>
    expect(await screen.findByRole('link', { name })).toHaveAttribute('href', href);

// Loaded once and kept for every test, so they all serve the same.
const bracketMeta = { games: [{ key: 'call_of_duty', name: 'Call of Duty', rulesets: [] }], formats: [] };

// The event store outlives each test, so each one uses its own event id.
const serve = (event: ReturnType<typeof bracketEvent>, others: Record<string, unknown> = {}) =>
    get.mockImplementation(
        apiGetFrom({
            [`/brackets/${event.id}`]: event,
            [`/brackets/${event.id}/decisions`]: [],
            '/brackets/meta': bracketMeta,
            ...others,
        }),
    );

const managed = (id: string, overrides: Record<string, unknown> = {}) =>
    bracketEvent({
        id,
        name: 'Friday Cup',
        canManage: true,
        isEventOwner: true,
        entrants: [bracketEntrant('e1', 'Alpha'), bracketEntrant('e2', 'Bravo')],
        ...overrides,
    });

const bracketOf = (status: 'draft' | 'published') => ({
    status,
    format: 'single_elim',
    seeds: ['e1', 'e2'],
    built: {
        rounds: [[builtMatch('r0m0', 0, 0, 'e1', 'e2')]],
        champion: null,
        placements: null,
        progress: { done: 0, total: 1 },
    },
    matches: { r0m0: { state: 'ready', reportedBy: [], issues: [], canReport: true } },
});
const live = { stage: 'live', bracket: bracketOf('published') };

describe('A page whose event is loading or not found', () => {
    it.each([
        ['the public bracket', '/brackets/evt-waiting'],
        ['a match', '/brackets/evt-waiting/matches/r0m0'],
        ['managing the event', '/host/events/evt-waiting'],
        ['its seeding', '/host/events/evt-waiting/seeding'],
        ['its Event Issue Queue', '/host/events/evt-waiting/queue'],
    ])('says it is loading: %s', (_page, url) => {
        get.mockReturnValue(new Promise(() => {}));
        openAt(url);
        expect(screen.getByText('Loading event…')).toBeInTheDocument();
    });

    it.each([
        ['the public bracket', '/brackets/evt-gone', 'Back home', '/'],
        ['a match', '/brackets/evt-gone/matches/r0m0', 'Back to the event', '/brackets/evt-gone'],
        ['managing the event', '/host/events/evt-gone', 'Back to your events', '/dashboard?tab=hosting'],
        ['its bracket', '/host/events/evt-gone/bracket', 'Back to your events', '/dashboard?tab=hosting'],
    ])('says it is not found, with a way back: %s', async (_page, url, label, back) => {
        get.mockImplementation(apiGetFrom({}));
        openAt(url);
        expect(await screen.findByRole('heading', { name: 'Event not found' })).toBeInTheDocument();
        await expectLink(label, back);
    });

    it('goes back to the event from a match its bracket lacks', async () => {
        serve(managed('evt-no-match', live));
        openAt('/brackets/evt-no-match/matches/nope');
        expect(await screen.findByRole('heading', { name: 'Match not found' })).toBeInTheDocument();
        await expectLink('Back to Friday Cup', '/brackets/evt-no-match');
    });
});

describe('Managing an event', () => {
    it('links to the dashboard, the public page and each section, marking the open one', async () => {
        serve(managed('evt-tabs'));
        openAt('/host/events/evt-tabs/entrants');
        await expectLink('Event Dashboard', '/dashboard?tab=hosting');
        await expectLink('View public page', '/brackets/evt-tabs');
        const tabs = within(screen.getByRole('navigation', { name: 'Manage event' }));
        expect(tabs.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
            '/host/events/evt-tabs',
            '/host/events/evt-tabs/entrants',
            '/host/events/evt-tabs/seeding',
            '/host/events/evt-tabs/bracket',
            '/host/events/evt-tabs/queue',
        ]);
        expect(tabs.getByRole('link', { current: 'page' })).toHaveTextContent('Entrants');
    });

    it.each([
        ['registration', 'Review entrants', 'entrants'],
        ['live', 'Open bracket', 'bracket'],
        ['complete', 'See final bracket', 'bracket'],
        ['cancelled', 'See entrants', 'entrants'],
    ])('links to the next step in %s', async (stage, label, section) => {
        serve(managed(`evt-next-${stage}`, { stage }));
        openAt(`/host/events/evt-next-${stage}`);
        await expectLink(label, `/host/events/evt-next-${stage}/${section}`);
    });

    it('links to the seeding before there is a bracket, and from a draft', async () => {
        serve(managed('evt-unseeded', { stage: 'seeding' }));
        const { unmount } = openAt('/host/events/evt-unseeded/bracket');
        await expectLink('Set seeding', '/host/events/evt-unseeded/seeding');
        unmount();

        serve(managed('evt-draft', { stage: 'seeding', bracket: bracketOf('draft') }));
        openAt('/host/events/evt-draft/bracket');
        await expectLink('Edit seeding', '/host/events/evt-draft/seeding');
    });

    it('links a live bracket to its queue and the public bracket, and the seeding to the bracket', async () => {
        serve(managed('evt-live', { ...live, openIssues: 2 }));
        const { unmount } = openAt('/host/events/evt-live/bracket');
        await expectLink('Open the queue', '/host/events/evt-live/queue');
        await expectLink('Player view', '/brackets/evt-live');
        unmount();

        openAt('/host/events/evt-live/seeding');
        await expectLink('Go to bracket', '/host/events/evt-live/bracket');
    });

    it.each([
        ['its match', 'r0m0', '/brackets/evt-issue-r0m0/matches/r0m0'],
        ['the bracket, without a match', null, '/host/events/evt-issue-null/bracket'],
    ])('takes a claimed issue to %s', async (_place, matchId, expected) => {
        const id = `evt-issue-${matchId}`;
        const issue = {
            id: 'issue-1',
            label: 'Disputed score',
            data: {},
            matchId,
            createdAt: '2030-01-10T19:00:00Z',
            status: 'open',
            claimedBy: null,
        };
        serve(managed(id, live), { [`/brackets/${id}/issues`]: { open: [issue], closed: [] } });
        post.mockResolvedValue({ data: { matchId } });
        openAt(`/host/events/${id}/queue`);
        fireEvent.click(await screen.findByRole('button', { name: 'Go to issue' }));
        expect(await screen.findByText(expected)).toBe(address());
    });
});

describe('The Event Dashboard', () => {
    const cup = bracketSummary({ id: 'evt-cup', name: 'Friday Cup', canManage: true });

    it('links an event you entered to its public page', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/entered': page([cup]), '/brackets/hosting': page([]) }));
        openAt('/dashboard?tab=entered');
        await expectLink(/Friday Cup/, '/brackets/evt-cup');
        await expectLink('Event page', '/brackets/evt-cup');
    });

    it('links an event you run to managing it and its public page', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/entered': page([]), '/brackets/hosting': page([cup]) }));
        openAt('/dashboard?tab=hosting');
        await expectLink(/Friday Cup/, '/host/events/evt-cup');
        await expectLink('Manage', '/host/events/evt-cup');
        await expectLink('Public page', '/brackets/evt-cup');
    });

    it('links a finished event to its results', async () => {
        const finished = { ...cup, stage: 'complete' };
        get.mockImplementation(apiGetFrom({ '/brackets/entered': page([finished]), '/brackets/hosting': page([]) }));
        openAt('/dashboard?tab=archived');
        await expectLink(/Friday Cup/, '/brackets/evt-cup');
        await expectLink('Results', '/brackets/evt-cup');
    });

    it('opens the page of a team just created', async () => {
        get.mockImplementation(apiGetFrom({ '/teams/me': [], '/teams/invites': [], '/brackets/meta': bracketMeta }));
        post.mockResolvedValue({ data: { public_id: 't-owls', name: 'Night Owls' } });
        openAt('/dashboard?tab=teams');
        fireEvent.click((await screen.findAllByRole('button', { name: 'Create team' }))[0]);
        const dialog = within(await screen.findByRole('dialog'));
        fireEvent.change(dialog.getByLabelText('Team name'), { target: { value: 'Night Owls' } });
        fireEvent.click(await dialog.findByRole('button', { name: 'Call of Duty' }));
        fireEvent.click(dialog.getByRole('button', { name: 'Create team' }));
        expect(await screen.findByText('/teams/t-owls')).toBe(address());
    });
});

describe('The public bracket and match pages', () => {
    it('shares the public address of the event', async () => {
        const writeText = jest.fn().mockResolvedValue(undefined);
        Object.assign(navigator, { clipboard: { writeText } });
        serve(managed('evt-share'));
        openAt('/host/events/evt-share');
        fireEvent.click((await screen.findAllByRole('button', { name: 'Share' }))[0]);
        fireEvent.click(await screen.findByRole('menuitem', { name: 'Copy link' }));
        expect(await screen.findByRole('menuitem', { name: 'Link copied' })).toBeInTheDocument();
        expect(writeText).toHaveBeenCalledWith('http://localhost/brackets/evt-share');
    });

    it('links a match to its event, its queue and the host', async () => {
        serve(managed('evt-match', live));
        openAt('/brackets/evt-match/matches/r0m0');
        await expectLink('Friday Cup', '/brackets/evt-match');
        await expectLink('Queue', '/host/events/evt-match/queue');
        await expectLink('HostCo', '/profile/hostpub/HostCo');
    });

    it('sends a player without a team to their teams', async () => {
        serve(bracketEvent({ id: 'evt-teamless', entrants: [], viewerEntrantId: null }), { '/teams/me': [] });
        openAt('/brackets/evt-teamless');
        fireEvent.click((await screen.findAllByRole('button', { name: 'Sign up' }))[0]);
        await expectLink('Make a team', '/dashboard?tab=teams');
    });

    it("sends a player who can't cover the entry fee to their wallet", async () => {
        const team = {
            public_id: 't-solo',
            name: 'Solo',
            my_role: 'captain',
            owner: mockPlayer,
            games: [{ key: 'call_of_duty', name: 'Call of Duty' }],
            members: [{ public_id: 'p-ace', username: 'Ace', role: 'captain' }],
        };
        serve(bracketEvent({ id: 'evt-fee', entrants: [], viewerEntrantId: null, money: { entryFeeCents: 500 } }), {
            '/teams/me': [team],
            '/wallet': { totalCents: 0, frozen: false },
        });
        openAt('/brackets/evt-fee');
        fireEvent.click((await screen.findAllByRole('button', { name: /^Sign up/ }))[0]);
        await expectLink('Add funds', '/profile#wallet');
    });
});
