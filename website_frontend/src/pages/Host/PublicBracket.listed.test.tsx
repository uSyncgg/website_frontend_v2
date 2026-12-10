import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PublicBracket } from './PublicBracket';
import { MatchPage } from './MatchPage';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, builtMatch, apiGetFrom } from 'test/bracketFixtures';
import { findDetailsCard, findDetailTerms } from 'test/eventDetails';

// Logged out: the public bracket of a listed LAN needs no account.
jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: null, profiles: [] }),
    useAuth: () => ({ session: null }),
}));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

// jsdom has no ResizeObserver, which the drawn bracket uses to size itself.
class NoResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeAll(() => {
    globalThis.ResizeObserver = NoResizeObserver;
});

// A listed LAN's entrant, as GET /brackets/:id sends it: a name and gamertags, no uSync team.
const lanTeam = (id: string, name: string, gamertags: string[]) =>
    bracketEntrant(id, name, { captain: '', teamId: null, teamName: null, gamertags });

const listedEvent = bracketEvent({
    id: 'evt-lan',
    name: 'Basai Crown Series',
    eventType: 'lan',
    teamSize: '4v4',
    locationType: 'in_person',
    venue: 'Basai Arena',
    maxEntrants: null,
    noShowMinutes: null,
    registrationOpen: false,
    stage: 'live',
    listedLan: true,
    viewerEntrantId: null,
    viewerCanAct: false,
    entrants: [
        lanTeam('e1', 'Alpha', ['Ace', 'Bolt']),
        lanTeam('e2', 'Bravo', ['Cinder']),
        lanTeam('e3', 'Charlie', []),
        lanTeam('e4', 'Delta', ['Drift']),
    ],
    bracket: {
        status: 'published',
        format: 'single_elim',
        seeds: ['e1', 'e2', 'e3', 'e4'],
        built: {
            rounds: [
                [builtMatch('r0m0', 0, 0, 'e1', 'e4'), builtMatch('r0m1', 0, 1, 'e2', 'e3')],
                [builtMatch('r1m0', 1, 0, null, null)],
            ],
            champion: null,
            placements: null,
            progress: { done: 0, total: 3 },
        },
        matches: {
            r0m0: {
                state: 'ready',
                reportedBy: [],
                issues: [],
                canAct: false,
                canReport: false,
                canReportNoShow: false,
                canDispute: false,
                noShowUnlocksAt: null,
                disputeClosesAt: null,
            },
        },
    },
});

const renderAt = (path: string) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/brackets/:eventId" element={<PublicBracket />} />
                <Route path="/brackets/:eventId/matches/:matchId" element={<MatchPage />} />
            </Routes>
        </MemoryRouter>,
    );

describe("A listed LAN's public bracket", () => {
    beforeEach(() => get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': listedEvent })));

    it('draws the bracket with entrants that have no uSync team', async () => {
        renderAt('/brackets/evt-lan');

        // The bracket tab opens first on a live event, so these names are the drawn bracket's.
        expect(await screen.findByRole('heading', { name: 'Bracket' })).toBeInTheDocument();
        for (const name of ['Alpha', 'Bravo', 'Charlie', 'Delta']) {
            expect(screen.getAllByText(name).length).toBeGreaterThan(0);
        }
    });

    it("lists each team's gamertags and offers no sign-up", async () => {
        renderAt('/brackets/evt-lan');
        fireEvent.click(await screen.findByRole('button', { name: 'Event info' }));

        const teams = screen.getByRole('list', { name: 'Teams' });
        expect(
            within(teams)
                .getAllByRole('listitem')
                .map((item) => item.textContent),
        ).toEqual(['Alpha: Ace, Bolt', 'Bravo: Cinder', 'Charlie', 'Delta: Drift']);
        expect(screen.queryByRole('heading', { name: 'Registration' })).toBeNull();
        expect(screen.queryByText(/sign up/i)).toBeNull();
        expect(screen.queryByText(/sign-ups/i)).toBeNull();
    });

    it('shows only the details that apply to a listed LAN', async () => {
        get.mockImplementation(
            apiGetFrom({
                '/brackets/evt-lan': bracketEvent({
                    ...listedEvent,
                    finalBestOf: 5,
                    restrictions: ['PC only'],
                    minEntrants: 4,
                    maxEntrants: 16,
                }),
            }),
        );
        renderAt('/brackets/evt-lan');
        fireEvent.click(await screen.findByRole('button', { name: 'Event info' }));

        expect(await findDetailTerms()).toEqual(['Type', 'Game', 'Format', 'Team size', 'Starts', 'Location']);
        expect(
            within(await findDetailsCard()).getByText('Single Elimination, best of 3 (finals best of 5)'),
        ).toBeInTheDocument();
    });

    it('shows the prize a listed LAN states', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': bracketEvent({ ...listedEvent, prize: '$5,000' }) }));
        renderAt('/brackets/evt-lan');
        fireEvent.click(await screen.findByRole('button', { name: 'Event info' }));

        expect(await findDetailTerms()).toEqual(['Type', 'Game', 'Format', 'Team size', 'Starts', 'Location', 'Prize']);
        expect(within(await findDetailsCard()).getByText('$5,000')).toBeInTheDocument();
        expect(screen.getAllByText('$5,000')).toHaveLength(2);
    });

    it('hides a zero prize on a listed LAN', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': bracketEvent({ ...listedEvent, prize: '$0' }) }));
        renderAt('/brackets/evt-lan');
        fireEvent.click(await screen.findByRole('button', { name: 'Event info' }));

        expect(await findDetailTerms()).not.toContain('Prize');
        expect(screen.queryByText('$0')).toBeNull();
    });

    it("shows a match's gamertags without a captain, reporting or chat", async () => {
        renderAt('/brackets/evt-lan/matches/r0m0');

        expect(await screen.findByRole('heading', { name: 'Alpha' })).toBeInTheDocument();
        for (const gamertag of ['Ace', 'Bolt', 'Drift']) expect(screen.getByText(gamertag)).toBeInTheDocument();
        expect(screen.queryByText(/Captain/)).toBeNull();
        expect(screen.queryByRole('button', { name: 'Report score' })).toBeNull();
        expect(screen.queryByRole('button', { name: /chat/i })).toBeNull();
    });
});

describe("A listed LAN's bracket before staff publish it", () => {
    // What GET /brackets/:id sends for a draft: no bracket, and no entrants unless the viewer is staff.
    const draftEvent = (canManage: boolean) =>
        bracketEvent({
            ...listedEvent,
            stage: 'closed',
            canManage,
            entrants: canManage ? listedEvent.entrants : [],
            bracket: null,
        });

    it('shows no teams to anyone but staff', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': draftEvent(false) }));

        renderAt('/brackets/evt-lan');

        expect(await screen.findByText('The teams are shown once uSync publishes the bracket.')).toBeInTheDocument();
        expect(screen.queryByRole('list', { name: 'Teams' })).toBeNull();
        expect(screen.queryByText('No teams yet.')).toBeNull();
    });

    it('still lists the teams for staff', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': draftEvent(true) }));

        renderAt('/brackets/evt-lan');

        const teams = await screen.findByRole('list', { name: 'Teams' });
        expect(within(teams).getAllByRole('listitem')).toHaveLength(4);
    });
});
