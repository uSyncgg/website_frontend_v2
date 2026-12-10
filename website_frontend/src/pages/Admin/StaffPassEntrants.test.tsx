import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type { StaffPassBracket, StaffPassEntrantsOut, StaffPassEventOut } from 'services/staffPasses';
import { StaffPassEvent } from './StaffPassEvent';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

const draft: StaffPassBracket = { public_id: 'evt-abc', status: 'draft' };

const passPage = (bracket: StaffPassBracket | null): StaffPassEventOut => ({
    generated_at: '2026-12-09T12:00:00Z',
    event: { id: 'e1', name: 'Basai Crown Series', date: 'Dec 12-14, 2026', path: '/basai-crown-series' },
    pass_tiers: [],
    shared_pass_capacities: [],
    pass_orders: [],
    bracket,
});

const entrantList: StaffPassEntrantsOut = {
    bracket: draft,
    team_size: 4,
    entrants: [
        {
            id: 'n1',
            source: 'pass_order',
            pass_order_id: 'o1',
            name: 'Alpha',
            purchased_name: 'Alpha',
            gamertags: ['Ace', 'Bolt'],
            excluded: false,
        },
        {
            id: 'n2',
            source: 'pass_order',
            pass_order_id: 'o2',
            name: 'Bravo Esports',
            purchased_name: 'Bravo',
            gamertags: [],
            excluded: true,
        },
        {
            id: 'n3',
            source: 'hand_added',
            pass_order_id: null,
            name: 'Charlie',
            purchased_name: null,
            gamertags: ['Cobra'],
            excluded: false,
        },
    ],
};

const renderPassPage = (page: StaffPassEventOut, entrants: StaffPassEntrantsOut | Error = entrantList) => {
    get.mockImplementation((path: string) => {
        if (path === '/admin/passes/events/e1') return Promise.resolve({ data: page });
        if (path === '/admin/passes/events/e1/bracket/entrants') {
            return entrants instanceof Error ? Promise.reject(entrants) : Promise.resolve({ data: entrants });
        }
        return Promise.reject(new Error(`unexpected ${path}`));
    });
    render(
        <MemoryRouter initialEntries={['/admin/passes/e1']}>
            <Routes>
                <Route path="/admin/passes/:eventId" element={<StaffPassEvent />} />
            </Routes>
        </MemoryRouter>,
    );
};

beforeEach(() => {
    get.mockReset();
});

describe('Pass page entrants', () => {
    test("lists the bracket's entrants with their source, gamertags and purchased name", async () => {
        renderPassPage(passPage(draft));

        const table = await screen.findByRole('table', { name: 'Entrants' });

        const rows = within(table).getAllByRole('row').slice(1);
        expect(rows.map((row) => within(row).getByRole('rowheader').textContent)).toEqual([
            'Alpha',
            'Bravo EsportsBought as: Bravo',
            'Charlie',
        ]);
        expect(within(rows[0]).getByText('Pass order')).toBeInTheDocument();
        expect(within(rows[0]).getByText('Ace, Bolt')).toBeInTheDocument();
        expect(within(rows[1]).getByText('Excluded')).toBeInTheDocument();
        expect(within(rows[1]).getByText('No gamertags')).toBeInTheDocument();
        expect(within(rows[2]).getByText('Added by hand')).toBeInTheDocument();
        expect(within(rows[2]).queryByText(/Bought as/)).toBeNull();
    });

    test('is read-only', async () => {
        renderPassPage(passPage(draft));

        const section = await screen.findByRole('region', { name: 'Entrants' });
        await within(section).findByRole('table', { name: 'Entrants' });

        expect(within(section).queryByRole('button')).toBeNull();
    });

    test('says when no team has entered yet', async () => {
        renderPassPage(passPage(draft), { ...entrantList, entrants: [] });

        const section = await screen.findByRole('region', { name: 'Entrants' });

        expect(await within(section).findByText(/No entrants yet/)).toBeInTheDocument();
    });

    test("shows an error when the entrants can't be loaded", async () => {
        renderPassPage(passPage(draft), new Error('down'));

        const section = await screen.findByRole('region', { name: 'Entrants' });

        expect(await within(section).findByText(/Unable to load the entrants/)).toBeInTheDocument();
    });

    test('has no entrants section, and loads none, before the bracket exists', async () => {
        renderPassPage(passPage(null));

        await screen.findByRole('button', { name: 'Create bracket' });

        expect(screen.queryByRole('region', { name: 'Entrants' })).toBeNull();
        expect(get).not.toHaveBeenCalledWith('/admin/passes/events/e1/bracket/entrants');
    });
});
