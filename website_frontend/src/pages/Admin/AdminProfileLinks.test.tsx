import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type { ApiResponse } from 'types/api';
import { AdminAnalytics } from './AdminAnalytics';

// The 'components' barrel pulls in LanMap, which Jest can't load.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));
jest.mock('services/supabaseClient', () => ({ supabase: {} }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

type Accounts = ApiResponse<'/admin/accounts', 'get'>;

const account = (fields: Pick<Accounts['accounts'][number], 'id' | 'username' | 'public_id' | 'email'>) => ({
    created_at: '2026-12-01T12:00:00Z',
    is_player: true,
    is_host: false,
    is_venue: false,
    profile_complete: true,
    games: [],
    linked: {},
    ...fields,
});

const accounts: Accounts = {
    generated_at: '2026-12-18T12:00:00Z',
    accounts: [
        account({ id: 'a1', username: 'Plays', public_id: 'playpub', email: 'plays@example.com' }),
        account({ id: 'a2', username: null, public_id: null, email: 'halfway@example.com' }),
    ],
};

const respondWith = (responses: Record<string, unknown>) =>
    get.mockImplementation((path: string) =>
        path in responses
            ? Promise.resolve({ data: responses[path] })
            : Promise.reject(new Error(`unexpected ${path}`)),
    );

const renderTab = (tab: string) =>
    render(
        <MemoryRouter initialEntries={[`/admin/analytics?tab=${tab}`]}>
            <Routes>
                <Route path="/admin/analytics" element={<AdminAnalytics />} />
            </Routes>
        </MemoryRouter>,
    );

beforeEach(() => get.mockReset());

describe('Accounts tab', () => {
    test('links a username to its profile in a new tab, and leaves an account without one as text', async () => {
        respondWith({ '/admin/accounts': accounts });
        renderTab('accounts');

        const plays = await screen.findByRole('row', { name: /plays@example\.com/ });
        const link = within(plays).getByRole('link', { name: 'Plays' });
        expect(link).toHaveAttribute('href', '/profile/playpub/Plays');
        expect(link).toHaveAttribute('target', '_blank');

        const halfway = screen.getByRole('row', { name: /halfway@example\.com/ });
        expect(within(halfway).queryByRole('link')).not.toBeInTheDocument();
        expect(within(halfway).getAllByRole('cell')[0]).toHaveTextContent('—');
    });
});
