import { fireEvent, render, screen, waitForElementToBeRemoved, within } from '@testing-library/react';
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
jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;
const del = apiClient.delete as jest.Mock;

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
                playoff: { built: false, resettable: false },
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

        it("doesn't let staff build the playoff bracket while a group match has no result", async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-groups': groupsEvent }));

            renderAt('/brackets/evt-groups');

            expect(await screen.findByRole('button', { name: 'Build playoff bracket' })).toBeDisabled();
            expect(screen.getByText('Every group match needs a result first.')).toBeInTheDocument();
        });

        it("doesn't offer visitors the playoff bracket", async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-groups': { ...groupsEvent, canManage: false } }));

            renderAt('/brackets/evt-groups');

            await screen.findByRole('table', { name: 'Group A standings' });
            expect(screen.queryByRole('button', { name: 'Build playoff bracket' })).toBeNull();
        });
    });

    describe('once every group match has a result', () => {
        const row = (id: string, place: number, wins: number, diff: number, tied = false) => ({
            id,
            place,
            played: 2,
            wins,
            losses: 2 - wins,
            diff,
            tied,
        });
        const played = (id: string, round: number, group: number, a: string, b: string) =>
            builtMatch(id, round, 0, a, b, {
                group,
                bestOf: 3,
                status: 'complete',
                scoreA: 2,
                scoreB: 1,
                winner: a,
                loser: b,
            });
        // Group A (Alpha, Delta, Echo) beat each other in a circle; Bravo won group B.
        const standingsA = [row('e1', 1, 1, 0, true), row('e4', 1, 1, 0, true), row('e5', 1, 1, 0, true)];
        const standingsB = [row('e2', 1, 2, 4), row('e3', 2, 1, 0), row('e6', 3, 0, -4)];
        const teams = [
            lanTeam('e1', 'Alpha'),
            lanTeam('e2', 'Bravo'),
            lanTeam('e3', 'Charlie'),
            lanTeam('e4', 'Delta'),
            lanTeam('e5', 'Echo'),
            lanTeam('e6', 'Foxtrot'),
        ];
        const groupsDone = (id: string) =>
            listedEvent({
                id,
                canManage: true,
                format: 'groups_double_elim',
                formatLabel: 'Groups + Double Elimination',
                groupCount: 2,
                groupBestOf: 3,
                entrants: teams,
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
                                    [played('g0r0m1', 0, 0, 'e4', 'e5')],
                                    [played('g0r1m0', 1, 0, 'e5', 'e1')],
                                    [played('g0r2m0', 2, 0, 'e1', 'e4')],
                                ],
                                standings: standingsA,
                            },
                            {
                                name: 'B',
                                entrants: ['e2', 'e3', 'e6'],
                                rounds: [
                                    [played('g1r0m1', 0, 1, 'e3', 'e6')],
                                    [played('g1r1m0', 1, 1, 'e2', 'e6')],
                                    [played('g1r2m0', 2, 1, 'e2', 'e3')],
                                ],
                                standings: standingsB,
                            },
                        ],
                        champion: null,
                        placements: null,
                        progress: { done: 6, total: 6 },
                    },
                    matches: Object.fromEntries(
                        ['g0r0m1', 'g0r1m0', 'g0r2m0', 'g1r0m1', 'g1r1m0', 'g1r2m0'].map((code) => [
                            code,
                            { ...readyMatch, state: 'complete' },
                        ]),
                    ),
                    playoff: { built: false, resettable: false },
                },
            });
        const preview = {
            groups: [
                { name: 'A', standings: standingsA },
                { name: 'B', standings: standingsB },
            ],
            winners: ['e2', 'e1', 'e3', 'e4'],
            losers: ['e5', 'e6'],
            ties: [
                { entrants: ['e1', 'e4', 'e5'], group: 'A', place: 1 },
                { entrants: ['e3', 'e4'], group: null, place: 2 },
            ],
            rematches: [],
        };
        // Answers the rematch check (POST .../playoff/check) after each move; `build` answers the build itself.
        const servePosts = (rematches: unknown[], build: () => Promise<unknown> = () => new Promise(() => {})) =>
            post.mockImplementation((path: string) =>
                path.endsWith('/bracket/playoff/check') ? Promise.resolve({ data: { rematches } }) : build(),
            );

        const openPreview = async (id: string, playoff: unknown = preview) => {
            get.mockImplementation(
                apiGetFrom({ [`/brackets/${id}`]: groupsDone(id), [`/admin/events/${id}/bracket/playoff`]: playoff }),
            );
            renderAt(`/brackets/${id}`);
            fireEvent.click(await screen.findByRole('button', { name: 'Build playoff bracket' }));
            return screen.findByRole('dialog', { name: 'Playoff preview' });
        };

        it("shows staff each group's final standings in the playoff preview", async () => {
            const dialog = await openPreview('evt-preview-groups');

            const table = await within(dialog).findByRole('table', { name: 'Group B final standings' });
            expect(
                within(table)
                    .getAllByRole('row')
                    .slice(1)
                    .map((tableRow) => tableRow.textContent),
            ).toEqual(['1Bravo20+4', '2Charlie110', '3Foxtrot02-4']);
            expect(within(dialog).getByRole('table', { name: 'Group A final standings' })).toBeInTheDocument();
        });

        it('shows the proposed winners and losers bracket seeds, marking tied entrants', async () => {
            const dialog = await openPreview('evt-preview-seeds');

            const winners = await within(dialog).findByRole('list', { name: 'Winners bracket seeds' });
            expect(
                within(winners)
                    .getAllByRole('listitem')
                    .map((item) => item.textContent),
            ).toEqual(['1Bravo', '2AlphaTied', '3CharlieTied', '4DeltaTied']);
            const losers = within(dialog).getByRole('list', { name: 'Losers bracket seeds' });
            expect(
                within(losers)
                    .getAllByRole('listitem')
                    .map((item) => item.textContent),
            ).toEqual(['1EchoTied', '2Foxtrot']);
        });

        it('lists every tie the rules cannot break, within a group and across groups', async () => {
            const dialog = await openPreview('evt-preview-ties');

            const ties = await within(dialog).findByRole('list', { name: 'Ties to settle' });
            expect(
                within(ties)
                    .getAllByRole('listitem')
                    .map((item) => item.textContent),
            ).toEqual([
                'Group A: Alpha, Delta and Echo are tied for 1st.',
                'Charlie and Delta are tied for 2nd across groups.',
            ]);
        });

        const seedsOf = (dialog: HTMLElement, side: 'Winners' | 'Losers') =>
            within(within(dialog).getByRole('list', { name: `${side} bracket seeds` }))
                .getAllByRole('listitem')
                .map((item) => item.textContent?.replace(/^\d+/, '').replace(/Tied$/, ''));

        it('lets staff move a tied entrant only among the seeds its tie holds', async () => {
            servePosts([]);
            const dialog = await openPreview('evt-preview-reorder');
            await within(dialog).findByRole('list', { name: 'Winners bracket seeds' });

            // Bravo and Foxtrot aren't tied, so they can't move; Alpha has no tied entrant above it.
            expect(within(dialog).queryByRole('button', { name: 'Move Bravo down' })).toBeNull();
            expect(within(dialog).queryByRole('button', { name: 'Move Foxtrot up' })).toBeNull();
            expect(within(dialog).getByRole('button', { name: 'Move Alpha up' })).toBeDisabled();
            // The two ties share Delta, so Alpha, Charlie, Delta and Echo settle as one.
            fireEvent.click(within(dialog).getByRole('button', { name: 'Move Alpha down' }));
            fireEvent.click(within(dialog).getByRole('button', { name: 'Move Echo up' }));

            expect(seedsOf(dialog, 'Winners')).toEqual(['Bravo', 'Charlie', 'Alpha', 'Echo']);
            expect(seedsOf(dialog, 'Losers')).toEqual(['Delta', 'Foxtrot']);
            expect(within(dialog).getByRole('button', { name: 'Move Delta down' })).toBeDisabled();
        });

        it("warns about the backend's same-group winners round 1 matches but still lets staff confirm", async () => {
            const id = 'evt-preview-rematch';
            servePosts([{ entrants: ['e2', 'e3'], group: 'B' }]);
            const dialog = await openPreview(id);
            await within(dialog).findByRole('list', { name: 'Winners bracket seeds' });
            expect(within(dialog).queryByText(/meet in winners round 1/)).toBeNull();

            // Seed 1 v 4 becomes Bravo v Charlie, both from group B.
            fireEvent.click(within(dialog).getByRole('button', { name: 'Move Delta up' }));

            expect(
                await within(dialog).findByText('Bravo and Charlie (group B) meet in winners round 1.'),
            ).toBeInTheDocument();
            expect(post).toHaveBeenCalledWith(`/admin/events/${id}/bracket/playoff/check`, {
                winners: ['e2', 'e1', 'e4', 'e3'],
                losers: ['e5', 'e6'],
            });
            expect(within(dialog).getByRole('button', { name: 'Confirm seeding' })).toBeEnabled();
        });

        it("shows the proposal's own same-group winners round 1 matches when it opens", async () => {
            const dialog = await openPreview('evt-preview-proposed-rematch', {
                ...preview,
                rematches: [{ entrants: ['e1', 'e4'], group: 'A' }],
            });

            expect(
                await within(dialog).findByText('Alpha and Delta (group A) meet in winners round 1.'),
            ).toBeInTheDocument();
            expect(post).not.toHaveBeenCalled();
        });

        // The bracket once staff have built its playoff bracket; `resettable` until a playoff match has a result.
        const withPlayoff = (id: string, resettable = true) => {
            const built = groupsDone(id) as unknown as { bracket: { built: Record<string, unknown> } };
            return {
                ...built,
                bracket: {
                    ...built.bracket,
                    built: {
                        ...built.bracket.built,
                        rounds: [
                            [builtMatch('r0m0', 0, 0, 'e2', 'e4'), builtMatch('r0m1', 0, 1, 'e3', 'e1')],
                            [builtMatch('r1m0', 1, 0, null, null)],
                        ],
                        losersRounds: [
                            [
                                builtMatch('l0m0', 0, 0, null, 'e5', { bracket: 'losers' }),
                                builtMatch('l0m1', 0, 1, null, 'e6', { bracket: 'losers' }),
                            ],
                            [builtMatch('l1m0', 1, 0, null, null, { bracket: 'losers' })],
                            [builtMatch('l2m0', 2, 0, null, null, { bracket: 'losers' })],
                        ],
                        grandFinal: [builtMatch('gf1', 0, 0, null, null, { bracket: 'grand' })],
                    },
                    matches: {
                        ...(built.bracket as unknown as { matches: Record<string, unknown> }).matches,
                        r0m0: resettable ? readyMatch : { ...readyMatch, state: 'complete' },
                        r0m1: readyMatch,
                    },
                    playoff: { built: true, resettable },
                },
            };
        };

        it('confirms the seeding as settled, then shows the double elimination bracket', async () => {
            const id = 'evt-preview-confirm';
            servePosts([], () => Promise.resolve({ data: withPlayoff(id) }));
            const dialog = await openPreview(id);
            await within(dialog).findByRole('list', { name: 'Winners bracket seeds' });
            fireEvent.click(within(dialog).getByRole('button', { name: 'Move Alpha down' }));

            fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm seeding' }));

            await waitForElementToBeRemoved(dialog);
            expect(post).toHaveBeenCalledWith(`/admin/events/${id}/bracket/playoff`, {
                winners: ['e2', 'e3', 'e1', 'e4'],
                losers: ['e5', 'e6'],
            });
            expect(screen.queryByRole('button', { name: 'Build playoff bracket' })).toBeNull();
            expect(screen.getByRole('heading', { name: 'Winners bracket' })).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: 'Losers bracket' })).toBeInTheDocument();
            expect(screen.getByRole('table', { name: 'Group A standings' })).toBeInTheDocument();
        });

        it("shows the backend's refusal to build in the preview", async () => {
            const refusal = 'Seed the playoff bracket as proposed: only tied entrants can swap places.';
            post.mockRejectedValue({ response: { status: 422, data: { detail: refusal } } });
            const dialog = await openPreview('evt-preview-build-refused');
            await within(dialog).findByRole('list', { name: 'Winners bracket seeds' });

            fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm seeding' }));

            expect(await within(dialog).findByRole('alert')).toHaveTextContent(refusal);
            expect(screen.getByRole('dialog', { name: 'Playoff preview' })).toBeInTheDocument();
        });

        it('lets staff close it without building', async () => {
            const dialog = await openPreview('evt-preview-close');
            await within(dialog).findByRole('list', { name: 'Winners bracket seeds' });

            fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

            expect(screen.queryByRole('dialog')).toBeNull();
            expect(post).not.toHaveBeenCalled();
        });

        it("shows the backend's refusal in the preview", async () => {
            const refusal = 'The playoff bracket is seeded once every group match has a result.';
            get.mockImplementation((path: string) =>
                path === '/brackets/evt-preview-refused'
                    ? Promise.resolve({ data: groupsDone('evt-preview-refused') })
                    : Promise.reject({ response: { status: 409, data: { detail: refusal } } }),
            );
            renderAt('/brackets/evt-preview-refused');
            fireEvent.click(await screen.findByRole('button', { name: 'Build playoff bracket' }));

            const dialog = await screen.findByRole('dialog', { name: 'Playoff preview' });
            expect(await within(dialog).findByRole('alert')).toHaveTextContent(refusal);
        });

        it("doesn't let staff decide a group match once the playoff bracket is built, saying why", async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-locked': withPlayoff('evt-locked') }));

            renderAt('/brackets/evt-locked/matches/g0r0m1');

            expect(await screen.findByRole('button', { name: 'Decide this match' })).toBeDisabled();
            expect(
                screen.getByText(
                    'Group results are locked while the playoff bracket is built. Reset it to change one.',
                ),
            ).toBeInTheDocument();
        });

        it('still lets staff decide a playoff match', async () => {
            get.mockImplementation(apiGetFrom({ '/brackets/evt-unlocked': withPlayoff('evt-unlocked') }));

            renderAt('/brackets/evt-unlocked/matches/r0m0');

            expect(await screen.findByRole('button', { name: 'Decide this match' })).toBeEnabled();
        });

        describe('resetting the playoff bracket', () => {
            beforeEach(() => {
                jest.spyOn(window, 'confirm').mockReturnValue(true);
            });
            afterEach(() => {
                jest.restoreAllMocks();
            });

            it('lets staff reset it and build it again', async () => {
                const id = 'evt-reset';
                get.mockImplementation(apiGetFrom({ [`/brackets/${id}`]: withPlayoff(id) }));
                del.mockResolvedValue({ data: groupsDone(id) });
                renderAt(`/brackets/${id}`);
                expect(screen.queryByRole('button', { name: 'Build playoff bracket' })).toBeNull();

                fireEvent.click(await screen.findByRole('button', { name: 'Reset playoff bracket' }));

                expect(await screen.findByRole('button', { name: 'Build playoff bracket' })).toBeEnabled();
                expect(del).toHaveBeenCalledWith(`/admin/events/${id}/bracket/playoff`);
                expect(screen.queryByRole('button', { name: 'Reset playoff bracket' })).toBeNull();
                expect(screen.queryByRole('heading', { name: 'Losers bracket' })).toBeNull();
            });

            it("doesn't reset when staff cancel", async () => {
                (window.confirm as jest.Mock).mockReturnValue(false);
                get.mockImplementation(apiGetFrom({ '/brackets/evt-reset-cancel': withPlayoff('evt-reset-cancel') }));
                renderAt('/brackets/evt-reset-cancel');

                fireEvent.click(await screen.findByRole('button', { name: 'Reset playoff bracket' }));

                expect(del).not.toHaveBeenCalled();
            });

            it("shows the backend's refusal to reset", async () => {
                const refusal = "A playoff match already has a result, so the playoff bracket can't be reset.";
                get.mockImplementation(apiGetFrom({ '/brackets/evt-reset-refused': withPlayoff('evt-reset-refused') }));
                del.mockRejectedValue({ response: { status: 409, data: { detail: refusal } } });
                renderAt('/brackets/evt-reset-refused');

                fireEvent.click(await screen.findByRole('button', { name: 'Reset playoff bracket' }));

                expect(await screen.findByRole('alert')).toHaveTextContent(refusal);
            });

            it("isn't offered once a playoff match has a result", async () => {
                get.mockImplementation(
                    apiGetFrom({ '/brackets/evt-reset-late': withPlayoff('evt-reset-late', false) }),
                );

                renderAt('/brackets/evt-reset-late');

                await screen.findByRole('heading', { name: 'Losers bracket' });
                expect(screen.queryByRole('button', { name: 'Reset playoff bracket' })).toBeNull();
                expect(screen.queryByRole('button', { name: 'Build playoff bracket' })).toBeNull();
            });
        });
    });
});
