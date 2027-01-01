import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ManageEvent } from './ManageEvent';
import { EventBracket } from './EventBracket';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, builtMatch, apiGetFrom } from 'test/bracketFixtures';
import 'test/noResizeObserver';

// A hosted event's host rules on matches from Manage > Bracket. A ruling that fails shows its error
// by the match it's about, not at the top of the page (#157).

jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: null, profiles: [] }),
    useAuth: () => ({ session: null }),
}));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;

const CLEAR_ERROR = 'The match this one fed has been played. Clear that match first.';

const team = (id: string, name: string) => bracketEntrant(id, name, { captain: `${id}-cap`, teamId: `t-${id}` });

const quiet = { reportedBy: [], issues: [], canReport: false, canReportNoShow: false, canDispute: false };

const bracket = {
    status: 'published',
    format: 'single_elim',
    seeds: ['e1', 'e2', 'e3', 'e4'],
    built: {
        rounds: [
            [
                builtMatch('r0m0', 0, 0, 'e1', 'e4', { status: 'complete', winner: 'e1', scoreA: 2, scoreB: 0 }),
                builtMatch('r0m1', 0, 1, 'e2', 'e3', { status: 'complete', winner: 'e2', scoreA: 2, scoreB: 1 }),
            ],
            [builtMatch('r1m0', 1, 0, 'e1', 'e2', { status: 'complete', winner: 'e1', scoreA: 2, scoreB: 0 })],
        ],
        champion: 'e1',
        placements: null,
        progress: { done: 3, total: 3 },
    },
    matches: {
        r0m0: { ...quiet, state: 'complete' },
        r0m1: { ...quiet, state: 'complete' },
        r1m0: { ...quiet, state: 'complete' },
    },
};

// A live hosted event: Alpha beat Delta, and the final Alpha plays next has been decided too.
const liveEvent = bracketEvent({
    id: 'evt-hosted',
    stage: 'live',
    canManage: true,
    isEventOwner: true,
    entrants: [team('e1', 'Alpha'), team('e2', 'Bravo'), team('e3', 'Charlie'), team('e4', 'Delta')],
    bracket,
});

const renderBracketTab = () =>
    render(
        <MemoryRouter initialEntries={['/host/events/evt-hosted/bracket']}>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route path="bracket" element={<EventBracket />} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );

const tryToClear = async () => {
    get.mockImplementation(apiGetFrom({ '/brackets/evt-hosted': liveEvent, '/brackets/evt-hosted/decisions': [] }));
    post.mockRejectedValue({ response: { status: 409, data: { detail: CLEAR_ERROR } } });
    renderBracketTab();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit result: Alpha vs Delta' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: "Clear so it's replayed" }));
    return dialog;
};

describe('Whoever runs the event, uSync staff too', () => {
    const show = async (event: object, link: string) => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-hosted': event, '/brackets/evt-hosted/decisions': [] }));
        renderBracketTab();
        await screen.findByRole('link', { name: link });
    };

    it('is who issues in the queue wait for', async () => {
        await show({ ...liveEvent, openIssues: 2 }, 'Open the queue');
        expect(
            screen.getByText('Disputes, no-shows and unanswered reports wait in the queue for whoever runs the event.'),
        ).toBeInTheDocument();
    });

    it('is who can see a draft', async () => {
        await show({ ...liveEvent, stage: 'seeding', bracket: { ...bracket, status: 'draft' } }, 'Edit seeding');
        expect(screen.getByText(/^Only the people running this event can see this\./)).toBeInTheDocument();
    });
});

describe('Clearing a hosted match result after the next match is decided', () => {
    it('shows the error in the match dialog, not at the top of the page', async () => {
        const dialog = await tryToClear();

        expect(await within(dialog).findByRole('alert')).toHaveTextContent(CLEAR_ERROR);
        expect(screen.getAllByRole('alert')).toHaveLength(1);
    });

    it('clears the error when the host dismisses it', async () => {
        const dialog = await tryToClear();
        const alert = await within(dialog).findByRole('alert');

        fireEvent.click(within(alert).getByRole('button', { name: 'Dismiss' }));

        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('clears the error when the host takes another action on the match', async () => {
        const dialog = await tryToClear();
        await within(dialog).findByRole('alert');
        post.mockReturnValue(new Promise(() => {}));

        fireEvent.click(within(dialog).getByRole('button', { name: 'Save decision' }));

        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('clears the error when the host closes the dialog', async () => {
        const dialog = await tryToClear();
        await within(dialog).findByRole('alert');

        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        fireEvent.click(screen.getByRole('button', { name: 'Edit result: Alpha vs Delta' }));

        expect(within(screen.getByRole('dialog')).queryByRole('alert')).toBeNull();
    });
});

describe('While a hosted match ruling is in flight', () => {
    const startRuling = async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-hosted': liveEvent, '/brackets/evt-hosted/decisions': [] }));
        post.mockReturnValue(new Promise(() => {}));
        renderBracketTab();
        fireEvent.click(await screen.findByRole('button', { name: 'Edit result: Alpha vs Delta' }));
        const dialog = screen.getByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Save decision' }));
        return dialog;
    };

    it('sends one request when the host clicks again', async () => {
        const dialog = await startRuling();

        fireEvent.click(within(dialog).getByRole('button', { name: 'Save decision' }));
        fireEvent.click(within(dialog).getByRole('button', { name: "Clear so it's replayed" }));

        expect(post).toHaveBeenCalledTimes(1);
    });

    it("can't be closed, so its result can't land on another match", async () => {
        const dialog = await startRuling();

        fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        fireEvent.keyDown(document, { key: 'Escape' });
        fireEvent.mouseDown(dialog);

        expect(screen.getByRole('dialog')).toBe(dialog);
    });
});

// Two decisions the host can revert; reverting the first fails because the final it fed has been played.
const decisions = [
    {
        id: 'dec-1',
        matchId: 'r0m0',
        action: 'award',
        before: { status: 'pending' },
        after: { status: 'complete', winner: 'e1', scoreA: 2, scoreB: 0 },
        by: 'Host',
        at: '2026-12-05T18:00:00Z',
        reverted: false,
        canRevert: true,
    },
    {
        id: 'dec-2',
        matchId: 'r0m1',
        action: 'award',
        before: { status: 'pending' },
        after: { status: 'complete', winner: 'e2', scoreA: 2, scoreB: 1 },
        by: 'Host',
        at: '2026-12-05T18:05:00Z',
        reverted: false,
        canRevert: true,
    },
];

const decisionRow = (matchName: string) => {
    const row = screen.getAllByRole('listitem').find((item) => within(item).queryByText(matchName));
    if (!row) throw new Error(`No decision row for ${matchName}`);
    return row;
};

const showDecisions = async () => {
    get.mockImplementation(
        apiGetFrom({ '/brackets/evt-hosted': liveEvent, '/brackets/evt-hosted/decisions': decisions }),
    );
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    renderBracketTab();
    await screen.findAllByRole('button', { name: 'Revert' });
};

const tryToRevert = async () => {
    post.mockRejectedValue({ response: { status: 409, data: { detail: CLEAR_ERROR } } });
    await showDecisions();
    const row = decisionRow('Alpha vs Delta');
    fireEvent.click(within(row).getByRole('button', { name: 'Revert' }));
    return row;
};

describe('Reverting a decision after the match it fed is played', () => {
    afterEach(() => jest.restoreAllMocks());

    it("shows the error under that decision's row, not at the top of the page", async () => {
        const row = await tryToRevert();

        expect(await within(row).findByRole('alert')).toHaveTextContent(CLEAR_ERROR);
        expect(screen.getAllByRole('alert')).toHaveLength(1);
    });

    it('clears the error when the host dismisses it', async () => {
        const row = await tryToRevert();
        const alert = await within(row).findByRole('alert');

        fireEvent.click(within(alert).getByRole('button', { name: 'Dismiss' }));

        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('clears the error when the host reverts another decision', async () => {
        const row = await tryToRevert();
        await within(row).findByRole('alert');
        post.mockReturnValue(new Promise(() => {}));

        fireEvent.click(within(decisionRow('Bravo vs Charlie')).getByRole('button', { name: 'Revert' }));

        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('clears the error when the host cancels another revert', async () => {
        const row = await tryToRevert();
        await within(row).findByRole('alert');
        jest.spyOn(window, 'confirm').mockReturnValue(false);

        fireEvent.click(within(decisionRow('Bravo vs Charlie')).getByRole('button', { name: 'Revert' }));

        expect(screen.queryByRole('alert')).toBeNull();
        expect(post).toHaveBeenCalledTimes(1);
    });
});

describe('While a revert is in flight', () => {
    afterEach(() => jest.restoreAllMocks());

    it('sends one request when the host clicks Revert again', async () => {
        post.mockReturnValue(new Promise(() => {}));
        await showDecisions();
        const revertButton = within(decisionRow('Alpha vs Delta')).getByRole('button', { name: 'Revert' });

        fireEvent.click(revertButton);
        fireEvent.click(revertButton);
        fireEvent.click(within(decisionRow('Bravo vs Charlie')).getByRole('button', { name: 'Revert' }));

        expect(post).toHaveBeenCalledTimes(1);
    });
});

describe("A listed LAN's group stage once its playoff bracket is built", () => {
    const playedGroupMatch = (id: string, round: number, a: string, b: string) =>
        builtMatch(id, round, 0, a, b, { group: 0, status: 'complete', winner: a, scoreA: 1, scoreB: 0 });
    const lockedEvent = bracketEvent({
        id: 'evt-hosted',
        stage: 'live',
        canManage: true,
        listedLan: true,
        format: 'groups_double_elim',
        groupCount: 1,
        groupBestOf: 1,
        entrants: [team('e1', 'Alpha'), team('e2', 'Bravo'), team('e3', 'Charlie')],
        bracket: {
            status: 'published',
            format: 'groups_double_elim',
            seeds: ['e1', 'e2', 'e3'],
            built: {
                rounds: [[builtMatch('r0m0', 0, 0, 'e1', 'e2')]],
                losersRounds: [[builtMatch('l0m0', 0, 0, null, 'e3', { bracket: 'losers' })]],
                grandFinal: [builtMatch('gf1', 0, 0, null, null, { bracket: 'grand' })],
                groups: [
                    {
                        name: 'A',
                        entrants: ['e1', 'e2', 'e3'],
                        rounds: [
                            [playedGroupMatch('g0r0m1', 0, 'e2', 'e3')],
                            [playedGroupMatch('g0r1m0', 1, 'e1', 'e3')],
                            [playedGroupMatch('g0r2m0', 2, 'e1', 'e2')],
                        ],
                        standings: [],
                    },
                ],
                champion: null,
                placements: null,
                progress: { done: 3, total: 6 },
            },
            matches: {
                g0r0m1: { ...quiet, state: 'complete' },
                g0r1m0: { ...quiet, state: 'complete' },
                g0r2m0: { ...quiet, state: 'complete' },
                r0m0: { ...quiet, state: 'ready' },
            },
            playoff: { built: true, resettable: true },
        },
    });
    const groupDecision = { ...decisions[0], id: 'dec-group', matchId: 'g0r2m0' };

    it("doesn't open group matches for a ruling, or offer to revert their decisions, saying why", async () => {
        get.mockImplementation(
            apiGetFrom({ '/brackets/evt-hosted': lockedEvent, '/brackets/evt-hosted/decisions': [groupDecision] }),
        );

        renderBracketTab();

        expect(await screen.findByRole('button', { name: 'Report result: Alpha vs Bravo' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit result: Alpha vs Bravo' })).toBeNull();
        expect(
            screen.getByText('Group results are locked while the playoff bracket is built. Reset it to change one.'),
        ).toBeInTheDocument();
        await screen.findByText(/Result awarded: /);
        expect(screen.queryByRole('button', { name: 'Revert' })).toBeNull();
    });
});
