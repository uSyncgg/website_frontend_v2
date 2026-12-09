import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type { AdminPassEventOut, AdminPassOrder } from 'services/adminPasses';
import { AdminPassEvent } from './AdminPassEvent';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

const teamPassOrder: AdminPassOrder = {
    id: 'o1',
    pass_tier_id: 't1',
    pass_tier: 'Team Pass',
    team_name: 'Crown Kings',
    contact_username: 'kingpin',
    contact_email: 'kingpin@example.com',
    org_twitter: '@CrownKings',
    players: [
        { gamertag: 'Ace#1', socials: { twitter: '@ace' } },
        { gamertag: 'Bee#2', socials: {} },
    ],
    custom_field_answers: { shirt_size: 'L', needs_monitor: true },
    paid_at: '2026-12-08T18:30:00Z',
    price_cents: 10000,
    platform_fee_cents: 650,
    total_cents: 10650,
    status: 'paid',
    stripe_payment_intent_id: 'pi_crown_kings',
};

const spectatorPassOrder: AdminPassOrder = {
    id: 'o2',
    pass_tier_id: 't2',
    pass_tier: 'Spectator Pass',
    team_name: null,
    contact_username: 'watcher',
    contact_email: 'watcher@example.com',
    org_twitter: null,
    players: [{ gamertag: 'watcher', socials: {} }],
    custom_field_answers: {},
    paid_at: '2026-12-07T10:00:00Z',
    price_cents: 2500,
    platform_fee_cents: 200,
    total_cents: 2700,
    status: 'paid',
    stripe_payment_intent_id: 'pi_watcher',
};

const passPage = (passOrders: AdminPassOrder[]): AdminPassEventOut => ({
    generated_at: '2026-12-09T12:00:00Z',
    event: { id: 'e1', name: 'Basai Crown Series', date: 'Dec 12-14, 2026', path: '/basai-crown-series' },
    pass_tiers: [],
    shared_pass_capacities: [],
    pass_orders: passOrders,
});

const renderPassPage = (page: AdminPassEventOut) => {
    get.mockImplementation((path: string) =>
        path === '/admin/passes/events/e1'
            ? Promise.resolve({ data: page })
            : Promise.reject(new Error(`unexpected ${path}`)),
    );
    render(
        <MemoryRouter initialEntries={['/admin/passes/e1']}>
            <Routes>
                <Route path="/admin/passes/:eventId" element={<AdminPassEvent />} />
            </Routes>
        </MemoryRouter>,
    );
};

beforeEach(() => get.mockReset());

describe('Pass page pass orders', () => {
    test('lists each pass order in the order the backend sends them, newest paid first', async () => {
        renderPassPage(passPage([teamPassOrder, spectatorPassOrder]));

        const table = await screen.findByRole('table', { name: 'Pass orders' });
        expect(
            within(table)
                .getAllByRole('rowheader')
                .map((cell) => cell.textContent),
        ).toEqual(['Crown Kings', 'watcher']);
        expect(screen.getByText('2 paid pass orders')).toBeInTheDocument();
    });

    test('shows everything the buyer entered and paid', async () => {
        renderPassPage(passPage([teamPassOrder]));

        const row = await screen.findByRole('row', { name: /Crown Kings/ });
        for (const text of [
            'Team Pass',
            'kingpin',
            'kingpin@example.com',
            '@CrownKings',
            'Ace#1',
            'twitter: @ace',
            'Bee#2',
            'shirt_size: L',
            'needs_monitor: Yes',
            '$100.00',
            '$6.50',
            '$106.50',
            'paid',
        ]) {
            expect(within(row).getByText(text)).toBeInTheDocument();
        }
        expect(within(row).getByText(/Dec 8, 2026/)).toBeInTheDocument();
    });

    test('a pass order on a tier without a team shows the contact username in place of a team name', async () => {
        renderPassPage(passPage([spectatorPassOrder]));

        const row = await screen.findByRole('row', { name: /Spectator Pass/ });
        expect(within(row).getByRole('rowheader')).toHaveTextContent('watcher');
    });

    test('the Stripe payment intent ID is hidden until the row is expanded', async () => {
        renderPassPage(passPage([teamPassOrder]));

        const expand = await screen.findByRole('button', { name: 'Show details for Crown Kings' });
        expect(expand).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText('pi_crown_kings')).not.toBeInTheDocument();

        fireEvent.click(expand);

        expect(screen.getByText('pi_crown_kings')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Hide details for Crown Kings' })).toHaveAttribute(
            'aria-expanded',
            'true',
        );
    });

    test('says so when the event has no paid pass orders yet', async () => {
        renderPassPage(passPage([]));

        expect(await screen.findByText('No paid pass orders yet.')).toBeInTheDocument();
        expect(screen.queryByRole('table', { name: 'Pass orders' })).not.toBeInTheDocument();
    });
});

describe('Pass page pass order status filter', () => {
    const refundedPassOrder: AdminPassOrder = { ...teamPassOrder, id: 'o3', status: 'refunded' };

    const renderWithPagesByStatus = (pagesByStatus: Record<string, AdminPassEventOut>) => {
        get.mockImplementation((path: string, config?: { params?: { status?: string } }) => {
            const page = config?.params?.status ? pagesByStatus[config.params.status] : undefined;
            return path === '/admin/passes/events/e1' && page
                ? Promise.resolve({ data: page })
                : Promise.reject(new Error(`unexpected ${path} ${JSON.stringify(config)}`));
        });
        render(
            <MemoryRouter initialEntries={['/admin/passes/e1']}>
                <Routes>
                    <Route path="/admin/passes/:eventId" element={<AdminPassEvent />} />
                </Routes>
            </MemoryRouter>,
        );
    };

    test('shows paid pass orders by default', async () => {
        renderWithPagesByStatus({ paid: passPage([spectatorPassOrder]) });

        expect(await screen.findByRole('combobox', { name: 'Status' })).toHaveValue('paid');
        expect(get).toHaveBeenCalledTimes(1);
        expect(get).toHaveBeenCalledWith('/admin/passes/events/e1', { params: { status: 'paid' } });
        expect(screen.getByText('1 paid pass order')).toBeInTheDocument();
    });

    test('choosing a status re-requests the pass page with that status and lists what comes back', async () => {
        renderWithPagesByStatus({
            paid: passPage([spectatorPassOrder]),
            refunded: passPage([refundedPassOrder]),
        });

        fireEvent.change(await screen.findByRole('combobox', { name: 'Status' }), {
            target: { value: 'refunded' },
        });

        expect(await screen.findByText('1 refunded pass order')).toBeInTheDocument();
        expect(get).toHaveBeenLastCalledWith('/admin/passes/events/e1', { params: { status: 'refunded' } });
        expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('refunded');
        expect(screen.getByRole('row', { name: /Crown Kings/ })).toBeInTheDocument();
        expect(screen.queryByRole('row', { name: /Spectator Pass/ })).not.toBeInTheDocument();
    });

    test('the refunded option says it includes chargebacks', async () => {
        renderWithPagesByStatus({ paid: passPage([]) });

        const filter = await screen.findByRole('combobox', { name: 'Status' });
        expect(within(filter).getByRole('option', { name: 'Refunded (incl. chargebacks)' })).toHaveValue('refunded');
        expect(
            within(filter)
                .getAllByRole('option')
                .map((option) => option.getAttribute('value')),
        ).toEqual(['paid', 'pending', 'payment_failed', 'canceled', 'expired', 'refunded']);
    });

    test('the empty state names the chosen status', async () => {
        renderWithPagesByStatus({ paid: passPage([spectatorPassOrder]), expired: passPage([]) });

        fireEvent.change(await screen.findByRole('combobox', { name: 'Status' }), {
            target: { value: 'expired' },
        });

        expect(await screen.findByText('No expired pass orders yet.')).toBeInTheDocument();
        expect(screen.getByText('0 expired pass orders')).toBeInTheDocument();
    });
});
