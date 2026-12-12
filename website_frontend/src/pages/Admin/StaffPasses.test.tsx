import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import apiClient from 'services/apiClient';
import type { StaffPassEventOut, StaffPassEventsOut } from 'services/staffPasses';
import { AdminAnalytics } from './AdminAnalytics';
import { StaffPassEvent } from './StaffPassEvent';

// The 'components' barrel pulls in LanMap, which Jest can't load.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));
jest.mock('services/supabaseClient', () => ({ supabase: {} }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

const basai = {
    id: 'e1',
    name: 'Basai Crown Series',
    date: 'Dec 12-14, 2026',
    path: '/basai-crown-series',
};

const passEvents: StaffPassEventsOut = {
    generated_at: '2026-12-09T12:00:00Z',
    events: [
        { ...basai, tier_count: 3, total_paid: 12, total_capacity: 40, sold_out: false },
        {
            id: 'e2',
            name: 'Frostbite Open',
            date: 'January 2027',
            path: '/frostbite-open',
            tier_count: 1,
            total_paid: 0,
            total_capacity: 16,
            sold_out: false,
        },
    ],
};

const basaiPassPage: StaffPassEventOut = {
    generated_at: '2026-12-09T12:00:00Z',
    event: basai,
    pass_tiers: [],
    shared_pass_capacities: [],
    pass_orders: [],
    bracket: null,
};

const respondWith = (responses: Record<string, unknown>) =>
    get.mockImplementation((path: string) =>
        path in responses
            ? Promise.resolve({ data: responses[path] })
            : Promise.reject(new Error(`unexpected ${path}`)),
    );

const CurrentUrl = () => {
    const location = useLocation();
    return <output aria-label="Current URL">{location.pathname + location.search}</output>;
};

const renderStaffArea = (url: string) =>
    render(
        <MemoryRouter initialEntries={[url]}>
            <Routes>
                <Route path="/admin/analytics" element={<AdminAnalytics />} />
                <Route path="/admin/passes/:eventId" element={<StaffPassEvent />} />
            </Routes>
            <CurrentUrl />
        </MemoryRouter>,
    );

beforeEach(() => get.mockReset());

describe('Passes tab', () => {
    test('lists each listed LAN selling passes with its date and number of pass tiers', async () => {
        respondWith({ '/admin/passes/events': passEvents });

        renderStaffArea('/admin/analytics?tab=passes');

        const basaiRow = await screen.findByRole('row', { name: /Basai Crown Series/ });
        expect(within(basaiRow).getByText('Dec 12-14, 2026')).toBeInTheDocument();
        expect(within(basaiRow).getByText('3')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Frostbite Open' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Passes' })).toHaveAttribute('aria-selected', 'true');
    });

    test('opening the tab keeps it in the URL', async () => {
        respondWith({ '/admin/analytics': { totals: {}, signups: [], games: {} }, '/admin/passes/events': passEvents });

        renderStaffArea('/admin/analytics');
        fireEvent.click(screen.getByRole('tab', { name: 'Passes' }));

        expect(await screen.findByRole('link', { name: 'Basai Crown Series' })).toBeInTheDocument();
        expect(screen.getByRole('status', { name: 'Current URL' })).toHaveTextContent('/admin/analytics?tab=passes');
    });

    test('says so when no listed LAN is selling passes', async () => {
        respondWith({ '/admin/passes/events': { generated_at: '2026-12-09T12:00:00Z', events: [] } });

        renderStaffArea('/admin/analytics?tab=passes');

        expect(await screen.findByText('No listed LANs are selling passes right now.')).toBeInTheDocument();
    });
});

describe('Pass page', () => {
    test('clicking an event in the Passes tab opens its pass page with the event header', async () => {
        respondWith({ '/admin/passes/events': passEvents, '/admin/passes/events/e1': basaiPassPage });

        renderStaffArea('/admin/analytics?tab=passes');
        fireEvent.click(await screen.findByRole('link', { name: 'Basai Crown Series' }));

        expect(await screen.findByRole('heading', { level: 1, name: 'Basai Crown Series' })).toBeInTheDocument();
        expect(screen.getByText('Dec 12-14, 2026')).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Public pass page' })).not.toBeInTheDocument();
        expect(screen.getByRole('status', { name: 'Current URL' })).toHaveTextContent('/admin/passes/e1');
    });

    test('links back to the Passes tab', async () => {
        respondWith({ '/admin/passes/events/e1': basaiPassPage });

        renderStaffArea('/admin/passes/e1');

        expect(await screen.findByRole('link', { name: 'Back to Passes' })).toHaveAttribute(
            'href',
            '/admin/analytics?tab=passes',
        );
    });

    test('explains a 404: the event is unknown or has no pass tiers', async () => {
        get.mockRejectedValue({ response: { status: 404, data: { detail: 'Not found' } } });

        renderStaffArea('/admin/passes/missing');

        expect(
            await screen.findByText("This event doesn't exist or isn't selling passes through uSync."),
        ).toBeInTheDocument();
    });

    const checkedPassOrder = {
        id: 'o1',
        pass_tier_id: 't1',
        pass_tier: 'Team Pass',
        team_name: null,
        contact_username: 'kingpin',
        contact_email: 'kingpin@example.com',
        org_twitter: null,
        players: [{ gamertag: 'Ace', socials: { twitter: '@ace' } }],
        custom_field_answers: { region: 'NA', needs_monitor: true },
        paid_at: null,
        price_cents: 100,
        platform_fee_cents: 10,
        total_cents: 110,
        status: 'paid',
        stripe_payment_intent_id: null,
    };

    test('shows a pass order that passes the response checks', async () => {
        respondWith({ '/admin/passes/events/e1': { ...basaiPassPage, pass_orders: [checkedPassOrder] } });

        renderStaffArea('/admin/passes/e1');

        expect(await screen.findByText('kingpin@example.com')).toBeInTheDocument();
    });

    test.each([
        ['a player whose socials are not answers', { players: [{ gamertag: 'Ace', socials: 5 }] }],
        ['a player that is not an object', { players: ['Ace'] }],
        ['a custom answer that is not text or yes/no', { custom_field_answers: { region: { nested: true } } }],
        ['an unknown status', { status: 'charged_back' }],
        ['a missing contact email', { contact_email: undefined }],
    ])('refuses a pass page with %s rather than show unchecked buyer data', async (_, change) => {
        respondWith({
            '/admin/passes/events/e1': { ...basaiPassPage, pass_orders: [{ ...checkedPassOrder, ...change }] },
        });

        renderStaffArea('/admin/passes/e1');

        expect(await screen.findByText('Unable to load this pass page right now.')).toBeInTheDocument();
        expect(screen.queryByText('kingpin@example.com')).not.toBeInTheDocument();
    });
});

describe('Passes tab response checks', () => {
    test('refuses a pass events list that is not what the backend promises', async () => {
        respondWith({
            '/admin/passes/events': { generated_at: '2026-12-09T12:00:00Z', events: [{ id: 'e1', name: 5 }] },
        });

        renderStaffArea('/admin/analytics?tab=passes');

        expect(await screen.findByText('Unable to load pass sales right now.')).toBeInTheDocument();
    });
});
