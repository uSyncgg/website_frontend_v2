import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type { StaffPassEventOut, StaffPassOrder } from 'services/staffPasses';
import { StaffPassEvent } from './StaffPassEvent';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

const teamPassOrder: StaffPassOrder = {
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

const spectatorPassOrder: StaffPassOrder = {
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

const passPage = (passOrders: StaffPassOrder[]): StaffPassEventOut => ({
    generated_at: '2026-12-09T12:00:00Z',
    event: { id: 'e1', name: 'Basai Crown Series', date: 'Dec 12-14, 2026', path: '/basai-crown-series' },
    pass_tiers: [],
    shared_pass_capacities: [],
    pass_orders: passOrders,
    bracket: null,
});

const renderPassPage = (page: StaffPassEventOut) => {
    get.mockImplementation((path: string) =>
        path === '/admin/passes/events/e1'
            ? Promise.resolve({ data: page })
            : Promise.reject(new Error(`unexpected ${path}`)),
    );
    render(
        <MemoryRouter initialEntries={['/admin/passes/e1']}>
            <Routes>
                <Route path="/admin/passes/:eventId" element={<StaffPassEvent />} />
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

    test("shows custom answers and socials under the host's labels, or their key when unlabelled", async () => {
        renderPassPage({
            ...passPage([teamPassOrder]),
            pass_tiers: [
                {
                    id: 't1',
                    name: 'Team Pass',
                    price_cents: 10000,
                    team_size: 2,
                    is_active: true,
                    paid: 1,
                    held: 0,
                    remaining: null,
                    capacity: null,
                    limited_by_shared_capacity: false,
                    shared_pass_capacity_id: null,
                    custom_field_labels: { shirt_size: 'Shirt size' },
                    player_field_labels: { twitter: 'Twitter / X' },
                },
            ],
        });

        const row = await screen.findByRole('row', { name: /Crown Kings/ });
        expect(within(row).getByText('Shirt size: L')).toBeInTheDocument();
        expect(within(row).getByText('needs_monitor: Yes')).toBeInTheDocument();
        expect(within(row).getByText('Twitter / X: @ace')).toBeInTheDocument();
        expect(within(row).queryByText('shirt_size: L')).not.toBeInTheDocument();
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
    const refundedPassOrder: StaffPassOrder = { ...teamPassOrder, id: 'o3', status: 'refunded' };

    const renderWithPagesByStatus = (pagesByStatus: Record<string, StaffPassEventOut>) => {
        get.mockImplementation((path: string, config?: { params?: { status?: string } }) => {
            const page = config?.params?.status ? pagesByStatus[config.params.status] : undefined;
            return path === '/admin/passes/events/e1' && page
                ? Promise.resolve({ data: page })
                : Promise.reject(new Error(`unexpected ${path} ${JSON.stringify(config)}`));
        });
        render(
            <MemoryRouter initialEntries={['/admin/passes/e1']}>
                <Routes>
                    <Route path="/admin/passes/:eventId" element={<StaffPassEvent />} />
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
        expect(within(filter).getByRole('option', { name: 'Refunded (including chargebacks)' })).toHaveValue(
            'refunded',
        );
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

    test('the pass page stays up while the chosen status reloads, with only the pass orders waiting', async () => {
        let sendRefundedPage: (page: StaffPassEventOut) => void = () => {};
        get.mockImplementation((path: string, config?: { params?: { status?: string } }) =>
            config?.params?.status === 'refunded'
                ? new Promise((resolve) => {
                      sendRefundedPage = (page) => resolve({ data: page });
                  })
                : Promise.resolve({ data: passPage([spectatorPassOrder]) }),
        );
        render(
            <MemoryRouter initialEntries={['/admin/passes/e1']}>
                <Routes>
                    <Route path="/admin/passes/:eventId" element={<StaffPassEvent />} />
                </Routes>
            </MemoryRouter>,
        );

        fireEvent.change(await screen.findByRole('combobox', { name: 'Status' }), {
            target: { value: 'refunded' },
        });

        expect(await screen.findByText('Loading refunded pass orders...')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1, name: 'Basai Crown Series' })).toBeInTheDocument();
        expect(screen.getByRole('table', { name: 'Pass Tiers' })).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('refunded');
        expect(screen.queryByRole('row', { name: /Spectator Pass/ })).not.toBeInTheDocument();

        act(() => sendRefundedPage(passPage([refundedPassOrder])));

        expect(await screen.findByText('1 refunded pass order')).toBeInTheDocument();
        expect(screen.queryByText('Loading refunded pass orders...')).not.toBeInTheDocument();
    });

    test('if the chosen status fails to load, the pass page stays up and says so where the pass orders go', async () => {
        get.mockImplementation((path: string, config?: { params?: { status?: string } }) =>
            config?.params?.status === 'expired'
                ? Promise.reject({ response: { status: 500 } })
                : Promise.resolve({ data: passPage([spectatorPassOrder]) }),
        );
        render(
            <MemoryRouter initialEntries={['/admin/passes/e1']}>
                <Routes>
                    <Route path="/admin/passes/:eventId" element={<StaffPassEvent />} />
                </Routes>
            </MemoryRouter>,
        );

        fireEvent.change(await screen.findByRole('combobox', { name: 'Status' }), {
            target: { value: 'expired' },
        });

        expect(await screen.findByText('Unable to load expired pass orders right now.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1, name: 'Basai Crown Series' })).toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('expired');
        expect(screen.queryByRole('row', { name: /Spectator Pass/ })).not.toBeInTheDocument();
    });
});
