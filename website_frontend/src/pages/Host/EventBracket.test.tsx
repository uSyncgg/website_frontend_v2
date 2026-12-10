import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ManageEvent } from './ManageEvent';
import { EventBracket } from './EventBracket';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, builtMatch, apiGetFrom } from 'test/bracketFixtures';

// A hosted event's host rules on matches from Manage > Bracket. A ruling that fails shows its error
// by the match it's about, not at the top of the page (#157).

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

const CLEAR_ERROR = 'The match this one fed has been played. Clear that match first.';

const team = (id: string, name: string) => bracketEntrant(id, name, { captain: `${id}-cap`, teamId: `t-${id}` });

const quiet = { reportedBy: [], issues: [], canReport: false, canReportNoShow: false, canDispute: false };

// A live hosted event: Alpha beat Delta, and the final Alpha plays next has been decided too.
const liveEvent = bracketEvent({
    id: 'evt-hosted',
    stage: 'live',
    canManage: true,
    isHost: true,
    entrants: [team('e1', 'Alpha'), team('e2', 'Bravo'), team('e3', 'Charlie'), team('e4', 'Delta')],
    bracket: {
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
    },
});

const tryToClear = async () => {
    get.mockImplementation(apiGetFrom({ '/brackets/evt-hosted': liveEvent, '/brackets/evt-hosted/decisions': [] }));
    post.mockRejectedValue({ response: { status: 409, data: { detail: CLEAR_ERROR } } });
    render(
        <MemoryRouter initialEntries={['/host/events/evt-hosted/bracket']}>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route path="bracket" element={<EventBracket />} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Edit result: Alpha vs Delta' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: "Clear so it's replayed" }));
    return dialog;
};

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

const tryToRevert = async () => {
    get.mockImplementation(
        apiGetFrom({ '/brackets/evt-hosted': liveEvent, '/brackets/evt-hosted/decisions': decisions }),
    );
    post.mockRejectedValue({ response: { status: 409, data: { detail: CLEAR_ERROR } } });
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    render(
        <MemoryRouter initialEntries={['/host/events/evt-hosted/bracket']}>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route path="bracket" element={<EventBracket />} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );
    await screen.findAllByRole('button', { name: 'Revert' });
    const row = screen
        .getAllByRole('listitem')
        .find((item) => within(item).queryByText('Alpha vs Delta')) as HTMLElement;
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
});
