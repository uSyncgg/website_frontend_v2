import { fireEvent, render, screen, within } from '@testing-library/react';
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

type Wallets = ApiResponse<'/admin/wallets/summary', 'get'>;

const money = { depositedCents: 0, earningsCents: 0, pendingWithdrawalCents: 0 };

const wallets: Wallets = {
    generatedAt: '2026-12-18T12:00:00Z',
    items: [
        {
            ...money,
            accountId: 'a1',
            username: 'Plays',
            publicId: 'playpub',
            email: 'plays@example.com',
            frozen: false,
        },
        { ...money, accountId: 'a3', username: null, publicId: null, email: 'gone@example.com', frozen: false },
    ],
    totals: money,
    deletedAccounts: { ...money, walletCount: 0 },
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

// jsdom has no scrolling, and picking a wallet scrolls to its tools.
Element.prototype.scrollIntoView = jest.fn();

beforeEach(() => get.mockReset());

const renderFinance = () => {
    respondWith({ '/admin/wallets/summary': wallets, '/admin/withdrawals': { items: [] } });
    renderTab('finance');
};

const expectProfileLinkInNewTab = async () => {
    const plays = await screen.findByRole('row', { name: /plays@example\.com/ });
    const link = within(plays).getByRole('link', { name: 'Plays' });
    expect(link).toHaveAttribute('href', '/profile/playpub/Plays');
    expect(link).toHaveAttribute('target', '_blank');
};

const expectPlainDash = (email: RegExp) => {
    const row = screen.getByRole('row', { name: email });
    expect(within(row).queryByRole('link')).not.toBeInTheDocument();
    expect(within(row).getAllByRole('cell')[0]).toHaveTextContent('—');
};

describe('Accounts tab', () => {
    test('links a username to its profile in a new tab, and leaves an account without one as text', async () => {
        respondWith({ '/admin/accounts': accounts });
        renderTab('accounts');

        await expectProfileLinkInNewTab();
        expectPlainDash(/halfway@example\.com/);
    });
});

describe('Finance tab wallets', () => {
    test('links a username to its profile in a new tab, and leaves a wallet without one as text', async () => {
        renderFinance();

        await expectProfileLinkInNewTab();
        expectPlainDash(/gone@example\.com/);
    });

    test('clicking a username opens the profile and also loads that wallet into the tools', async () => {
        renderFinance();

        fireEvent.click(await screen.findByRole('link', { name: 'Plays' }));

        expect(get).toHaveBeenCalledWith('/admin/wallets', { params: { email: 'plays@example.com' } });
    });

    test('Enter on a username still opens the profile and also loads that wallet into the tools', async () => {
        renderFinance();

        const notCancelled = fireEvent.keyDown(await screen.findByRole('link', { name: 'Plays' }), { key: 'Enter' });

        expect(notCancelled).toBe(true);
        expect(get).toHaveBeenCalledWith('/admin/wallets', { params: { email: 'plays@example.com' } });
    });
});
