import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type { StaffPassEventOut, StaffPassEventsOut } from 'services/staffPasses';
import { AdminAnalytics } from './AdminAnalytics';
import { StaffPassEvent } from './StaffPassEvent';

// The 'components' barrel pulls in LanMap, which Jest can't load.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));
jest.mock('services/supabaseClient', () => ({ supabase: {} }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

const basai = { id: 'e1', name: 'Basai Crown Series', date: 'Dec 12-14, 2026', path: '/basai-crown-series' };

const tier = {
    price_cents: 5000,
    team_size: 4,
    is_active: true,
    limited_by_shared_capacity: false,
    shared_pass_capacity_id: null,
    custom_field_labels: {},
    player_field_labels: {},
};

const basaiPassPage: StaffPassEventOut = {
    generated_at: '2026-12-09T12:00:00Z',
    event: basai,
    pass_tiers: [
        { ...tier, id: 't1', name: 'Team Pass', paid: 20, held: 2, remaining: 10, capacity: 32 },
        { ...tier, id: 't2', name: 'Spectator', team_size: 1, paid: 5, held: 1, remaining: null, capacity: null },
        { ...tier, id: 't3', name: 'Early Bird', is_active: false, paid: 7, held: 0, remaining: 0, capacity: 7 },
        {
            ...tier,
            id: 't4',
            name: 'Player Pass',
            paid: 30,
            held: 3,
            remaining: 4,
            capacity: 50,
            limited_by_shared_capacity: true,
            shared_pass_capacity_id: 's1',
        },
    ],
    shared_pass_capacities: [{ id: 's1', name: 'Venue Floor', paid: 35, held: 1, remaining: 4, capacity: 40 }],
    pass_orders: [],
    bracket: null,
};

const passEvents: StaffPassEventsOut = {
    generated_at: '2026-12-09T12:00:00Z',
    events: [
        { ...basai, tier_count: 4, total_paid: 62, total_capacity: 96, sold_out: false },
        {
            id: 'e2',
            name: 'Frostbite Open',
            date: 'January 2027',
            path: '/frostbite-open',
            tier_count: 2,
            total_paid: 16,
            total_capacity: 16,
            sold_out: true,
        },
        {
            id: 'e3',
            name: 'Lakeside LAN',
            date: 'March 2027',
            path: '/lakeside-lan',
            tier_count: 1,
            total_paid: 9,
            total_capacity: null,
            sold_out: false,
        },
    ],
};

const respondWith = (responses: Record<string, unknown>) =>
    get.mockImplementation((path: string) =>
        path in responses
            ? Promise.resolve({ data: responses[path] })
            : Promise.reject(new Error(`unexpected ${path}`)),
    );

const renderStaffArea = (url: string) =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <Routes>
                <Route path="/admin/analytics" element={<AdminAnalytics />} />
                <Route path="/admin/passes/:eventId" element={<StaffPassEvent />} />
            </Routes>
        </MemoryRouter>,
    );

// Cell text under each column header, so a test reads "Remaining" rather than a column index.
const cellsByColumn = (table: HTMLElement, row: HTMLElement) => {
    const headers = within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent ?? '');
    const cells = within(row).getAllByRole('cell');
    return Object.fromEntries(headers.map((header, index) => [header, cells[index]]));
};

beforeEach(() => get.mockReset());

describe('Pass page counts', () => {
    const openPassTiers = async () => {
        respondWith({ '/admin/passes/events/e1': basaiPassPage });
        renderStaffArea('/admin/passes/e1');
        return screen.findByRole('table', { name: 'Pass Tiers' });
    };

    test('shows Paid, Held, Remaining and Capacity for each pass tier', async () => {
        const table = await openPassTiers();

        const teamPass = cellsByColumn(table, within(table).getByRole('row', { name: /Team Pass/ }));
        expect(teamPass.Paid).toHaveTextContent(/^20$/);
        expect(teamPass.Held).toHaveTextContent(/^2$/);
        expect(teamPass.Remaining).toHaveTextContent(/^10$/);
        expect(teamPass.Capacity).toHaveTextContent(/^32$/);
    });

    test("shows each pass tier's price and team size", async () => {
        const table = await openPassTiers();

        const teamPass = cellsByColumn(table, within(table).getByRole('row', { name: /Team Pass/ }));
        expect(teamPass.Price).toHaveTextContent(/^\$50\.00$/);
        expect(teamPass['Team Size']).toHaveTextContent(/^4$/);
        const spectator = cellsByColumn(table, within(table).getByRole('row', { name: /Spectator/ }));
        expect(spectator['Team Size']).toHaveTextContent(/^1$/);
    });

    test('shows Unlimited for a pass tier with no capacity', async () => {
        const table = await openPassTiers();

        const spectator = cellsByColumn(table, within(table).getByRole('row', { name: /Spectator/ }));
        expect(spectator.Remaining).toHaveTextContent(/^Unlimited$/);
        expect(spectator.Capacity).toHaveTextContent(/^Unlimited$/);
        expect(spectator.Paid).toHaveTextContent(/^5$/);
    });

    test('marks inactive pass tiers and only them', async () => {
        const table = await openPassTiers();

        const earlyBird = within(table).getByRole('row', { name: /Early Bird/ });
        expect(within(earlyBird).getByText('Inactive')).toBeInTheDocument();
        expect(cellsByColumn(table, earlyBird).Paid).toHaveTextContent(/^7$/);
        expect(within(table).getAllByText('Inactive')).toHaveLength(1);
    });

    test('hints when the shared pass capacity is what limits a pass tier', async () => {
        const table = await openPassTiers();

        const playerPass = cellsByColumn(table, within(table).getByRole('row', { name: /Player Pass/ }));
        expect(playerPass.Remaining).toHaveTextContent('4');
        expect(within(playerPass.Remaining).getByText('Limited by shared capacity')).toBeInTheDocument();
        expect(playerPass['Shared Pass Capacity']).toHaveTextContent('Venue Floor');
        expect(within(table).getAllByText('Limited by shared capacity')).toHaveLength(1);
    });

    test('shows Paid, Held, Remaining and Capacity for each shared pass capacity', async () => {
        await openPassTiers();

        const table = screen.getByRole('table', { name: 'Shared Pass Capacities' });
        const venueFloor = cellsByColumn(table, within(table).getByRole('row', { name: /Venue Floor/ }));
        expect(venueFloor.Paid).toHaveTextContent(/^35$/);
        expect(venueFloor.Held).toHaveTextContent(/^1$/);
        expect(venueFloor.Remaining).toHaveTextContent(/^4$/);
        expect(venueFloor.Capacity).toHaveTextContent(/^40$/);
    });

    test('leaves out the shared pass capacity table when the event has none', async () => {
        respondWith({
            '/admin/passes/events/e1': { ...basaiPassPage, pass_tiers: [], shared_pass_capacities: [] },
        });

        renderStaffArea('/admin/passes/e1');

        expect(await screen.findByRole('table', { name: 'Pass Tiers' })).toBeInTheDocument();
        expect(screen.queryByRole('table', { name: 'Shared Pass Capacities' })).not.toBeInTheDocument();
    });
});

describe('Passes tab totals', () => {
    const openPassesTab = async () => {
        respondWith({ '/admin/passes/events': passEvents });
        renderStaffArea('/admin/analytics?tab=passes');
        await screen.findByRole('link', { name: 'Basai Crown Series' });
        return screen.getByRole('table');
    };

    test('shows total paid and total capacity per event', async () => {
        const table = await openPassesTab();

        const basaiRow = cellsByColumn(table, within(table).getByRole('row', { name: /Basai Crown Series/ }));
        expect(basaiRow.Paid).toHaveTextContent(/^62$/);
        expect(basaiRow.Capacity).toHaveTextContent(/^96$/);
    });

    test('shows Unlimited when an event has no total capacity', async () => {
        const table = await openPassesTab();

        const lakeside = cellsByColumn(table, within(table).getByRole('row', { name: /Lakeside LAN/ }));
        expect(lakeside.Capacity).toHaveTextContent(/^Unlimited$/);
    });

    test('badges sold-out events and only them', async () => {
        const table = await openPassesTab();

        const frostbite = within(table).getByRole('row', { name: /Frostbite Open/ });
        expect(within(frostbite).getByText('Sold out')).toBeInTheDocument();
        expect(within(table).getAllByText('Sold out')).toHaveLength(1);
    });
});
