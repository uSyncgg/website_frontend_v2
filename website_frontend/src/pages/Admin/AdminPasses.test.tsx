import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import apiClient from 'services/apiClient';
import type { AdminPassEventOut, AdminPassEventsOut } from 'services/adminPasses';
import { AdminAnalytics } from './AdminAnalytics';
import { AdminPassEvent } from './AdminPassEvent';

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

const passEvents: AdminPassEventsOut = {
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

const basaiPassPage: AdminPassEventOut = {
    generated_at: '2026-12-09T12:00:00Z',
    event: basai,
    pass_tiers: [],
    shared_pass_capacities: [],
    pass_orders: [],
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
                <Route path="/admin/passes/:eventId" element={<AdminPassEvent />} />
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
        expect(screen.getByRole('link', { name: 'Public pass page' })).toHaveAttribute(
            'href',
            '/passes/basai-crown-series',
        );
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
});
