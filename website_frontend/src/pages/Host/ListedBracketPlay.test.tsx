import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PublicBracket } from './PublicBracket';
import { MatchPage } from './MatchPage';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, builtMatch, apiGetFrom } from 'test/bracketFixtures';

// uSync staff run a listed LAN's bracket from its match pages, and everyone sees its placements (#154).

jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: null, profiles: [] }),
    useAuth: () => ({ session: null }),
}));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

const get = apiClient.get as jest.Mock;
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

const lanTeam = (id: string, name: string) =>
    bracketEntrant(id, name, { captain: '', teamId: null, teamName: null, gamertags: [] });

const readyMatch = {
    state: 'ready',
    reportedBy: [],
    issues: [],
    canAct: false,
    canReport: false,
    canReportNoShow: false,
    canDispute: false,
    noShowUnlocksAt: null,
    disputeClosesAt: null,
    chatId: null,
};

const listedEvent = (overrides: Record<string, unknown>) =>
    bracketEvent({
        id: 'evt-lan',
        name: 'Basai Crown Series',
        eventType: 'lan',
        teamSize: '4v4',
        registrationOpen: false,
        stage: 'live',
        listedLan: true,
        viewerEntrantId: null,
        viewerCanAct: false,
        entrants: [lanTeam('e1', 'Alpha'), lanTeam('e2', 'Bravo')],
        bracket: {
            status: 'published',
            format: 'single_elim',
            seeds: ['e1', 'e2'],
            built: {
                rounds: [[builtMatch('r0m0', 0, 0, 'e1', 'e2')]],
                champion: null,
                placements: null,
                progress: { done: 0, total: 1 },
            },
            matches: { r0m0: readyMatch },
        },
        ...overrides,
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

describe("A listed LAN bracket's play", () => {
    it('lets staff decide a match, with no link to the event issue queue', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': listedEvent({ canManage: true }) }));

        renderAt('/brackets/evt-lan/matches/r0m0');

        expect(await screen.findByRole('button', { name: 'Decide this match' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Queue/ })).toBeNull();
    });

    it('still links a hosted event manager to the queue', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': listedEvent({ canManage: true, listedLan: false }) }));

        renderAt('/brackets/evt-lan/matches/r0m0');

        expect(await screen.findByRole('link', { name: /Queue/ })).toHaveAttribute(
            'href',
            '/host/events/evt-lan/queue',
        );
    });

    it('shows the final placements once the bracket is complete', async () => {
        const complete = listedEvent({
            stage: 'complete',
            standings: [
                { entrantId: 'e2', placement: 1, prizeCents: null },
                { entrantId: 'e1', placement: 2, prizeCents: null },
            ],
        });
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': complete }));

        renderAt('/brackets/evt-lan');
        fireEvent.click(await screen.findByRole('button', { name: 'Event info' }));

        expect(screen.getByRole('heading', { name: 'Final standings' })).toBeInTheDocument();
        // Placements are the list items that start with one ("1st"); the Teams list's don't.
        expect(
            screen
                .getAllByRole('listitem')
                .map((item) => item.textContent)
                .filter((text) => /^\d/.test(text ?? '')),
        ).toEqual(['1stBravo', '2ndAlpha']);
    });

    describe('when clearing a result fails because the next match has been played', () => {
        const CLEAR_ERROR = 'The match this one fed has been played. Clear that match first.';
        const decided = () =>
            listedEvent({
                canManage: true,
                bracket: {
                    status: 'published',
                    format: 'single_elim',
                    seeds: ['e1', 'e2'],
                    built: {
                        rounds: [
                            [
                                builtMatch('r0m0', 0, 0, 'e1', 'e2', {
                                    status: 'complete',
                                    winner: 'e1',
                                    scoreA: 2,
                                    scoreB: 0,
                                }),
                            ],
                        ],
                        champion: null,
                        placements: null,
                        progress: { done: 1, total: 1 },
                    },
                    matches: { r0m0: { ...readyMatch, state: 'complete' } },
                },
            });

        const tryToClear = async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': decided() }));
            post.mockRejectedValue({ response: { status: 409, data: { detail: CLEAR_ERROR } } });
            renderAt('/brackets/evt-lan/matches/r0m0');
            fireEvent.click(await screen.findByRole('button', { name: 'Decide this match' }));
            const dialog = screen.getByRole('dialog');
            fireEvent.click(within(dialog).getByRole('button', { name: "Clear so it's replayed" }));
            return dialog;
        };

        it('shows the error in the match dialog, not at the top of the page', async () => {
            const dialog = await tryToClear();

            expect(await within(dialog).findByRole('alert')).toHaveTextContent(CLEAR_ERROR);
            expect(screen.getAllByRole('alert')).toHaveLength(1);
        });

        it('clears the error when uSync Staff dismiss it', async () => {
            const dialog = await tryToClear();
            const alert = await within(dialog).findByRole('alert');

            fireEvent.click(within(alert).getByRole('button', { name: 'Dismiss' }));

            expect(screen.queryByRole('alert')).toBeNull();
        });

        it('clears the error when uSync Staff close the dialog', async () => {
            const dialog = await tryToClear();
            await within(dialog).findByRole('alert');

            fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
            fireEvent.click(screen.getByRole('button', { name: 'Decide this match' }));

            expect(within(screen.getByRole('dialog')).queryByRole('alert')).toBeNull();
        });

        it('clears the error when uSync Staff take another action on the match', async () => {
            const dialog = await tryToClear();
            await within(dialog).findByRole('alert');
            post.mockReturnValue(new Promise(() => {}));

            fireEvent.click(within(dialog).getByRole('button', { name: 'Save decision' }));

            expect(screen.queryByRole('alert')).toBeNull();
        });
    });
    describe('with a group stage', () => {
        const groupMatch = (id: string, round: number, slot: number, a: string, b: string, overrides = {}) =>
            builtMatch(id, round, slot, a, b, { group: 0, bestOf: 3, ...overrides });
        const groupsEvent = listedEvent({
            id: 'evt-groups',
            canManage: true,
            format: 'groups_double_elim',
            formatLabel: 'Groups + Double Elimination',
            groupCount: 1,
            groupBestOf: 3,
            entrants: [lanTeam('e1', 'Alpha'), lanTeam('e2', 'Bravo'), lanTeam('e3', 'Charlie')],
            bracket: {
                status: 'published',
                format: 'groups_double_elim',
                seeds: ['e1', 'e2', 'e3'],
                built: {
                    rounds: [],
                    groups: [
                        {
                            name: 'A',
                            entrants: ['e1', 'e2', 'e3'],
                            rounds: [
                                [groupMatch('g0r0m1', 0, 1, 'e2', 'e3')],
                                [
                                    groupMatch('g0r1m0', 1, 0, 'e1', 'e3', {
                                        status: 'complete',
                                        scoreA: 0,
                                        scoreB: 2,
                                        forfeit: true,
                                        winner: 'e3',
                                        loser: 'e1',
                                    }),
                                ],
                                [groupMatch('g0r2m0', 2, 0, 'e1', 'e2')],
                            ],
                            standings: [
                                { id: 'e3', place: 1, played: 1, wins: 1, losses: 0, diff: 2, tied: false },
                                { id: 'e2', place: 2, played: 0, wins: 0, losses: 0, diff: 0, tied: false },
                                { id: 'e1', place: 3, played: 1, wins: 0, losses: 1, diff: -2, tied: false },
                            ],
                        },
                    ],
                    champion: null,
                    placements: null,
                    progress: { done: 1, total: 3 },
                },
                matches: { g0r0m1: readyMatch, g0r1m0: { ...readyMatch, state: 'complete' }, g0r2m0: readyMatch },
            },
        });

        it("shows staff each group's standings alongside its matches", async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-groups': groupsEvent }));

            renderAt('/brackets/evt-groups');

            const table = await screen.findByRole('table', { name: 'Group A standings' });
            expect(
                within(table)
                    .getAllByRole('row')
                    .slice(1)
                    .map((row) => row.textContent),
            ).toEqual(['1Charlie10+2', '2Bravo000', '3Alpha01-2']);
        });

        it('lets staff decide a group match', async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-groups': groupsEvent }));

            renderAt('/brackets/evt-groups/matches/g0r0m1');

            expect(await screen.findByRole('button', { name: 'Decide this match' })).toBeInTheDocument();
        });
    });
});
