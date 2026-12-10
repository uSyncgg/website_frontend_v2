import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type { StaffPassBracket, StaffPassEntrantsOut, StaffPassEventOut } from 'services/staffPasses';
import { StaffPassEvent } from './StaffPassEvent';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), delete: jest.fn() } }));

const get = apiClient.get as jest.Mock;
const remove = apiClient.delete as jest.Mock;

const published: StaffPassBracket = { public_id: 'evt-abc', status: 'published' };
const draft: StaffPassBracket = { public_id: 'evt-abc', status: 'draft' };

const passPage = (bracket: StaffPassBracket): StaffPassEventOut => ({
    generated_at: '2026-12-09T12:00:00Z',
    event: { id: 'e1', name: 'Basai Crown Series', date: 'Dec 12-14, 2026', path: '/basai-crown-series' },
    pass_tiers: [],
    shared_pass_capacities: [],
    pass_orders: [],
    bracket,
});

const entrants = (bracket: StaffPassBracket): StaffPassEntrantsOut => ({
    bracket,
    team_size: 2,
    entrants: [],
    possible_duplicates: [],
});

// The public bracket's matches, by code, as GET /brackets/:id sends them (only what's read here).
const bracketWith = (matchStates: Record<string, string>) => ({
    bracket: {
        status: 'published',
        matches: Object.fromEntries(Object.entries(matchStates).map(([code, state]) => [code, { state }])),
    },
});

// Each GET of the pass page answers with the next bracket in line (the last one repeats).
const renderPassPage = (matchStates: Record<string, string>, ...brackets: StaffPassBracket[]) => {
    const remaining = [...brackets];
    let current = remaining[0];
    get.mockImplementation((path: string) => {
        if (path === '/admin/passes/events/e1') {
            current = (remaining.length > 1 ? remaining.shift() : remaining[0]) ?? current;
            return Promise.resolve({ data: passPage(current) });
        }
        if (path === '/admin/passes/events/e1/bracket/entrants') return Promise.resolve({ data: entrants(current) });
        if (path === '/brackets/evt-abc') return Promise.resolve({ data: bracketWith(matchStates) });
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

const bracketSection = () => screen.findByRole('region', { name: 'Bracket' });

beforeEach(() => {
    get.mockReset();
    remove.mockReset();
    jest.spyOn(window, 'confirm').mockReturnValue(true);
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe('Unpublishing a listed LAN bracket', () => {
    test('staff unpublish a bracket with no results, and it goes back to seeding', async () => {
        remove.mockResolvedValue({ data: null });
        renderPassPage({ r0m0: 'ready', r0m1: 'ready' }, published, draft);
        const section = await bracketSection();
        await within(section).findByText(/Unpublish puts the bracket back/);
        const unpublish = within(section).getByRole('button', { name: 'Unpublish' });
        expect(unpublish).toBeEnabled();

        await userEvent.click(unpublish);

        expect(remove).toHaveBeenCalledWith('/admin/events/evt-abc/bracket');
        expect(await within(section).findByRole('link', { name: 'Seed bracket' })).toHaveAttribute(
            'href',
            '/host/events/evt-abc/seeding',
        );
        expect(within(section).queryByRole('button', { name: 'Unpublish' })).toBeNull();
        const entrantsSection = screen.getByRole('region', { name: 'Entrants' });
        expect(await within(entrantsSection).findByRole('form', { name: 'Add a team' })).toBeInTheDocument();
    });

    test('nothing happens when staff cancel the confirmation', async () => {
        jest.spyOn(window, 'confirm').mockReturnValue(false);
        renderPassPage({ r0m0: 'ready' }, published);
        const section = await bracketSection();
        await within(section).findByText(/Unpublish puts the bracket back/);
        const unpublish = within(section).getByRole('button', { name: 'Unpublish' });
        expect(unpublish).toBeEnabled();

        await userEvent.click(unpublish);

        expect(remove).not.toHaveBeenCalled();
    });

    test('is disabled once a match has a result', async () => {
        renderPassPage({ r0m0: 'complete', r0m1: 'ready' }, published);
        const section = await bracketSection();

        expect(await within(section).findByText(/already has a result/)).toBeInTheDocument();
        expect(within(section).getByRole('button', { name: 'Unpublish' })).toBeDisabled();
    });

    test('is disabled for a completed bracket', async () => {
        renderPassPage({}, { public_id: 'evt-abc', status: 'complete' });
        const section = await bracketSection();

        expect(await within(section).findByRole('button', { name: 'Unpublish' })).toBeDisabled();
        expect(get).not.toHaveBeenCalledWith('/brackets/evt-abc');
    });

    test('is not offered before the bracket is published', async () => {
        renderPassPage({}, draft);
        const section = await bracketSection();

        await within(section).findByRole('link', { name: 'Seed bracket' });
        expect(within(section).queryByRole('button', { name: 'Unpublish' })).toBeNull();
    });

    test('shows why when the backend refuses, for a result recorded since the page loaded', async () => {
        remove.mockRejectedValue({
            isAxiosError: true,
            response: {
                status: 409,
                data: { detail: "A match in this bracket already has a result, so it can't be reset." },
            },
        });
        renderPassPage({ r0m0: 'ready' }, published);
        const section = await bracketSection();
        await within(section).findByText(/Unpublish puts the bracket back/);
        const unpublish = within(section).getByRole('button', { name: 'Unpublish' });

        await userEvent.click(unpublish);

        expect(await within(section).findByRole('alert')).toHaveTextContent('already has a result');
    });
});

describe("Unpublishing when the results can't be checked", () => {
    test("says so and leaves Unpublish to the backend's check", async () => {
        renderPassPage({}, published);
        get.mockImplementation((path: string) => {
            if (path === '/admin/passes/events/e1') return Promise.resolve({ data: passPage(published) });
            if (path === '/admin/passes/events/e1/bracket/entrants')
                return Promise.resolve({ data: entrants(published) });
            return Promise.reject(new Error('Network Error'));
        });
        const section = await bracketSection();

        expect(await within(section).findByText("Couldn't check for results")).toBeInTheDocument();
        expect(within(section).getByRole('button', { name: 'Unpublish' })).toBeEnabled();
    });
});
