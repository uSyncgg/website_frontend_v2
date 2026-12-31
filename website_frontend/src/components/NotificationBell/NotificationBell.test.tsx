import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import apiClient from 'services/apiClient';
import { apiGetFrom } from 'test/bracketFixtures';
import { sendLiveRow } from 'test/fakeLogin';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import type { ApiResponse, ApiSchema } from 'types/api';
import { NotificationBell } from './NotificationBell';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

type Me = ApiResponse<'/users/me', 'get'>;

const get = jest.mocked(apiClient.get);
const post = jest.mocked(apiClient.post);

const player: Me['profiles'][number] = {
    type: 'player',
    username: 'Ace',
    public_id: 'acepub',
    profile_picture: null,
    bracket_hosting: false,
};
const me: Me = { verified: false, default_profile: player, profiles: [player] };

const row = (id: string, type: string, data: unknown) => ({
    id,
    type,
    data,
    read: false,
    created_at: '2026-12-30T12:00:00Z',
});
const matchReady = row('ready', 'match_ready', {
    event_id: 'evt-1',
    event_name: 'Cup',
    match_id: 'r0m0',
    opponent: 'Blues',
});

const openBell = async (notifications: ReturnType<typeof row>[], adminInvites: ApiSchema<'AdminInviteOut'>[] = []) => {
    get.mockImplementation(
        apiGetFrom({
            '/users/me': me,
            '/notifications': notifications,
            '/brackets/admin-invites': adminInvites,
            '/teams/invites/me': [],
        }),
    );
    post.mockResolvedValue({ data: [] });
    const view = renderPages(
        <CurrentUserProvider>
            <NotificationBell />
            <Routes>
                <Route path="*" element={<p>The page</p>} />
            </Routes>
        </CurrentUserProvider>,
        ['/'],
    );
    await settleAll();
    fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
    await settleAll();
    return view;
};

const buttons = () => {
    const [, ...inThePanel] = screen.getAllByRole('button').map((button) => button.textContent);
    return inThePanel;
};

let consoleError: jest.SpyInstance;
beforeEach(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => consoleError.mockRestore());

test('shows notifications it has no text for, with only Dismiss, next to the ones it does', async () => {
    const view = await openBell([
        row('unknown', 'prize_doubled', { event_name: 'Cup' }),
        row('broken', 'match_ready', { event_name: 'Cup' }),
        matchReady,
    ]);

    expect(screen.getAllByText('You have a new notification.')).toHaveLength(2);
    expect(buttons()).toEqual(['Dismiss', 'Dismiss', 'Go to match', 'Dismiss']);

    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss' })[0]);
    expect(post).toHaveBeenCalledWith('/notifications/read', { ids: ['unknown'] });
    expect(screen.getAllByText('You have a new notification.')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Go to match' }));
    await settleAll();
    expect(view.address()).toBe('/brackets/evt-1/matches/r0m0');
});

test.each([
    ['no data', null],
    ['text for its data', 'Cup'],
    ['a missing field', { event_name: 'Cup' }],
])('stays up when a live notification arrives with %s', async (_, data) => {
    await openBell([matchReady]);

    await sendLiveRow(row('live', 'opponent_reported', data));

    expect(screen.getByRole('button', { name: 'Notifications, 2 new' })).toBeInTheDocument();
    expect(screen.getByText('You have a new notification.')).toBeInTheDocument();
    expect(buttons()).toEqual(['Dismiss', 'Go to match', 'Dismiss']);
});

test("opens a listed event's Event Page", async () => {
    const view = await openBell([
        row('cancelled', 'event_cancelled', {
            event_id: '7f0c9a52-6d0e-4f0b-9a39-1f2f6c1f7e11',
            event_name: 'Frag Fest',
            event_path: '/games/halo/leagues/frag-fest',
            reason: 'admin',
        }),
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Go to event' }));
    await settleAll();

    expect(view.address()).toBe('/games/halo/leagues/frag-fest');
});

test('invites a player to be an event admin', async () => {
    await openBell(
        [],
        [
            {
                id: 'invite-1',
                eventId: 'evt-1',
                eventName: 'Cup',
                game: 'mw3',
                startsAt: null,
                host: { type: 'player', username: 'Hosty', public_id: 'hostpub', profile_picture: null },
            },
        ],
    );

    expect(screen.getByText(/invited you/)).toHaveTextContent('Hosty invited you to be an event admin for Cup.');
});
