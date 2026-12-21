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
            stage: 'seeding',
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

describe("A listed LAN's Groups + Double Elimination bracket", () => {
    const readyView = {
        state: 'ready',
        reportedBy: [],
        issues: [],
        canAct: false,
        canReport: false,
        canReportNoShow: false,
        canDispute: false,
        noShowUnlocksAt: null,
        disputeClosesAt: null,
    };
    const groupMatch = (id: string, group: number, round: number, slot: number, a: string, b: string) =>
        builtMatch(id, round, slot, a, b, { group, bestOf: 1 });
    const standingsRow = (id: string, place: number, wins: number, losses: number, diff: number, tied = false) => ({
        id,
        place,
        played: wins + losses,
        wins,
        losses,
        diff,
        tied,
    });

    // 6 teams in 2 groups of 3: one team sits out each round.
    const groupsEvent = bracketEvent({
        ...listedEvent,
        id: 'evt-groups',
        format: 'groups_double_elim',
        formatLabel: 'Groups + Double Elimination',
        groupCount: 2,
        groupBestOf: 1,
        entrants: [
            lanTeam('e1', 'Alpha', ['Ace']),
            lanTeam('e2', 'Bravo', ['Cinder']),
            lanTeam('e3', 'Charlie', []),
            lanTeam('e4', 'Delta', ['Drift']),
            lanTeam('e5', 'Echo', []),
            lanTeam('e6', 'Foxtrot', []),
        ],
        bracket: {
            status: 'published',
            format: 'groups_double_elim',
            seeds: ['e1', 'e2', 'e3', 'e4', 'e5', 'e6'],
            built: {
                rounds: [],
                groups: [
                    {
                        name: 'A',
                        entrants: ['e1', 'e4', 'e5'],
                        rounds: [
                            [groupMatch('g0r0m1', 0, 0, 1, 'e4', 'e5')],
                            [groupMatch('g0r1m0', 0, 1, 0, 'e1', 'e5')],
                            [groupMatch('g0r2m0', 0, 2, 0, 'e1', 'e4')],
                        ],
                        // Alpha has beaten Delta and Echo, who haven't played each other yet.
                        standings: [
                            standingsRow('e1', 1, 2, 0, 2),
                            standingsRow('e4', 2, 0, 1, -1, true),
                            standingsRow('e5', 2, 0, 1, -1, true),
                        ],
                    },
                    {
                        name: 'B',
                        entrants: ['e2', 'e3', 'e6'],
                        rounds: [
                            [groupMatch('g1r0m1', 1, 0, 1, 'e3', 'e6')],
                            [groupMatch('g1r1m0', 1, 1, 0, 'e2', 'e6')],
                            [groupMatch('g1r2m0', 1, 2, 0, 'e2', 'e3')],
                        ],
                        // Nothing played yet: everyone level.
                        standings: [
                            standingsRow('e2', 1, 0, 0, 0, true),
                            standingsRow('e3', 1, 0, 0, 0, true),
                            standingsRow('e6', 1, 0, 0, 0, true),
                        ],
                    },
                ],
                champion: null,
                placements: null,
                progress: { done: 0, total: 6 },
            },
            matches: Object.fromEntries(
                ['g0r0m1', 'g0r1m0', 'g0r2m0', 'g1r0m1', 'g1r1m0', 'g1r2m0'].map((code) => [code, readyView]),
            ),
        },
    });

    beforeEach(() => get.mockImplementation(apiGetFrom({ '/brackets/evt-groups': groupsEvent })));

    it('draws each group with its teams and rounds of matches, without a login', async () => {
        renderAt('/brackets/evt-groups');

        const groupA = await screen.findByRole('region', { name: 'Group A' });
        const groupB = screen.getByRole('region', { name: 'Group B' });
        expect(
            within(groupA)
                .getAllByRole('heading', { level: 4 })
                .map((heading) => heading.textContent),
        ).toEqual(['Round 1', 'Round 2', 'Round 3']);
        expect(
            within(groupA)
                .getAllByRole('button', { name: /^View match/ })
                .map((b) => b.getAttribute('aria-label')),
        ).toEqual(['View match: Delta vs Echo', 'View match: Alpha vs Echo', 'View match: Alpha vs Delta']);
        expect(within(groupB).getAllByRole('button', { name: /^View match/ })).toHaveLength(3);
        expect(within(groupB).queryByText('Alpha')).toBeNull();
    });

    // The header row's labels, then each entrant row's cells.
    const rowsOf = (table: HTMLElement) => [
        within(table)
            .getAllByRole('columnheader')
            .map((cell) => cell.textContent),
        ...within(table)
            .getAllByRole('row')
            .slice(1)
            .map((row) =>
                within(row)
                    .getAllByRole('cell')
                    .map((cell) => cell.textContent),
            ),
    ];

    it("shows each group's standings with record and map differential, flagging unresolved ties", async () => {
        renderAt('/brackets/evt-groups');

        const groupA = await screen.findByRole('region', { name: 'Group A' });
        const table = within(groupA).getByRole('table', { name: 'Group A standings' });
        expect(rowsOf(table)).toEqual([
            ['#', 'Entrant', 'W', 'L', '+/-'],
            ['1', 'Alpha', '2', '0', '+2'],
            ['T2', 'Delta', '0', '1', '-1'],
            ['T2', 'Echo', '0', '1', '-1'],
        ]);
        expect(within(groupA).getByText('T: tied, not yet settled.')).toBeInTheDocument();
    });

    it("doesn't rank a group before any of its matches has a result", async () => {
        renderAt('/brackets/evt-groups');

        const groupB = await screen.findByRole('region', { name: 'Group B' });
        const table = within(groupB).getByRole('table', { name: 'Group B standings' });
        expect(rowsOf(table).slice(1)).toEqual([
            ['–', 'Bravo', '0', '0', '0'],
            ['–', 'Charlie', '0', '0', '0'],
            ['–', 'Foxtrot', '0', '0', '0'],
        ]);
        expect(within(groupB).queryByText('T: tied, not yet settled.')).toBeNull();
    });

    it("opens a group match's page with its group and round", async () => {
        renderAt('/brackets/evt-groups/matches/g0r1m0');

        expect(await screen.findByRole('heading', { name: 'Alpha' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1, name: 'Group A · Round 2' })).toBeInTheDocument();
        expect(screen.getByText('Ace')).toBeInTheDocument();
    });

    describe('once staff build its playoff bracket', () => {
        const groupsBracket = groupsEvent.bracket as unknown as {
            built: Record<string, unknown>;
            matches: Record<string, unknown>;
        };
        const won = (match: ReturnType<typeof builtMatch>) => ({
            ...match,
            status: 'complete',
            scoreA: 2,
            scoreB: 0,
            winner: match.a,
            loser: match.b,
        });
        const losers = { bracket: 'losers' };
        // Winners: Alpha, Bravo, Delta, Charlie (1 v 4, 2 v 3); losers: Foxtrot, Echo.
        const withPlayoff = (id: string, overrides: Record<string, unknown> = {}) =>
            bracketEvent({
                ...groupsEvent,
                id,
                bracket: {
                    ...groupsBracket,
                    built: {
                        ...groupsBracket.built,
                        rounds: [
                            [won(builtMatch('r0m0', 0, 0, 'e1', 'e3')), won(builtMatch('r0m1', 0, 1, 'e2', 'e4'))],
                            [builtMatch('r1m0', 1, 0, 'e1', 'e2')],
                        ],
                        losersRounds: [
                            [
                                builtMatch('l0m0', 0, 0, 'e3', 'e6', losers),
                                builtMatch('l0m1', 0, 1, 'e4', 'e5', losers),
                            ],
                            [builtMatch('l1m0', 1, 0, null, null, losers)],
                            [builtMatch('l2m0', 2, 0, null, null, losers)],
                        ],
                        grandFinal: [builtMatch('gf1', 0, 0, null, null, { bracket: 'grand' })],
                        ...overrides,
                    },
                    matches: { ...groupsBracket.matches, r1m0: readyView, l0m0: readyView, l0m1: readyView },
                },
            });

        it('shows the double elimination bracket under the final group standings', async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-groups-playoff': withPlayoff('evt-groups-playoff') }));

            renderAt('/brackets/evt-groups-playoff');

            const winners = await screen.findByRole('heading', { name: 'Winners bracket' });
            const groupB = screen.getByRole('region', { name: 'Group B' });
            expect(groupB.compareDocumentPosition(winners) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
            expect(screen.getByRole('table', { name: 'Group A standings' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: 'Losers bracket' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: 'Grand final' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: 'Losers Round 1' })).toBeInTheDocument();
        });

        it('shows the placements from the double elimination bracket once it has a champion', async () => {
            get.mockImplementation(
                apiGetFrom({
                    '/brackets/evt-groups-done': withPlayoff('evt-groups-done', {
                        champion: 'e2',
                        placements: ['e2', 'e1', 'e4'],
                    }),
                }),
            );

            renderAt('/brackets/evt-groups-done');

            const podium = await screen.findByLabelText('Final placings');
            expect(podium).toHaveTextContent('1st placeBravo2nd placeAlpha3rd placeDelta');
        });

        it("names a playoff match's round on its page", async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-groups-round': withPlayoff('evt-groups-round') }));

            renderAt('/brackets/evt-groups-round/matches/r1m0');

            expect(await screen.findByRole('heading', { level: 1, name: 'Winners Final' })).toBeInTheDocument();
        });
    });
});
