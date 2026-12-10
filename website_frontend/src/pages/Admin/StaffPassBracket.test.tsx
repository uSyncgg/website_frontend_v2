import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type { StaffPassBracket, StaffPassEventOut } from 'services/staffPasses';
import { StaffPassEvent } from './StaffPassEvent';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;

const bracketMeta = {
    games: [],
    formats: [
        { key: 'single_elim', label: 'Single Elimination', description: '', hasFinal: true, minEntrants: 2 },
        { key: 'round_robin', label: 'Round Robin', description: '', hasFinal: false, minEntrants: 2 },
    ],
};

const passPage = (bracket: StaffPassBracket | null, date = 'Dec 12-14, 2026'): StaffPassEventOut => ({
    generated_at: '2026-12-09T12:00:00Z',
    event: { id: 'e1', name: 'Basai Crown Series', date, path: '/basai-crown-series' },
    pass_tiers: [],
    shared_pass_capacities: [],
    pass_orders: [],
    bracket,
});

// Each GET of the pass page answers with the next page in line (the last one repeats).
const renderPassPage = (...pages: StaffPassEventOut[]) => {
    const remaining = [...pages];
    get.mockImplementation((path: string) => {
        if (path === '/admin/passes/events/e1') {
            const page = remaining.length > 1 ? remaining.shift() : remaining[0];
            return Promise.resolve({ data: page });
        }
        if (path === '/brackets/meta') return Promise.resolve({ data: bracketMeta });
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

const openCreateForm = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Create bracket' }));
    return screen.findByRole('form', { name: 'Create bracket' });
};

beforeEach(() => {
    get.mockReset();
    post.mockReset();
});

describe('Pass page bracket', () => {
    test('offers the same format and best of options as hosted event creation', async () => {
        renderPassPage(passPage(null));

        const form = await openCreateForm();

        const formats = within(form).getByRole('combobox', { name: 'Format' });
        expect(
            within(formats)
                .getAllByRole('option')
                .map((option) => option.textContent),
        ).toEqual(['Single Elimination', 'Round Robin']);
        const bestOf = within(form).getByRole('combobox', { name: 'Best of' });
        expect(
            within(bestOf)
                .getAllByRole('option')
                .map((option) => option.textContent),
        ).toEqual(['Best of 1', 'Best of 3', 'Best of 5', 'Best of 7']);
    });

    test('offers a different finals best of only for elimination formats', async () => {
        renderPassPage(passPage(null));
        const form = await openCreateForm();

        fireEvent.click(within(form).getByRole('checkbox', { name: 'Finals are a different best of' }));
        expect(within(form).getByRole('combobox', { name: 'Finals best of' })).toBeInTheDocument();

        fireEvent.change(within(form).getByRole('combobox', { name: 'Format' }), {
            target: { value: 'round_robin' },
        });
        expect(within(form).queryByRole('checkbox', { name: 'Finals are a different best of' })).toBeNull();
        expect(within(form).queryByRole('combobox', { name: 'Finals best of' })).toBeNull();
    });

    test("prefills the start date from the listed LAN's date when it can be read", async () => {
        renderPassPage(passPage(null, 'Dec 12-14, 2026'));

        const form = await openCreateForm();

        expect(within(form).getByLabelText('Start date')).toHaveValue('2026-12-12');
        expect(within(form).getByLabelText('Start time')).toHaveValue('');
    });

    test("leaves the start date empty when the listed LAN's date can't be read", async () => {
        renderPassPage(passPage(null, 'Sometime in spring'));

        const form = await openCreateForm();

        expect(within(form).getByLabelText('Start date')).toHaveValue('');
    });

    test('creates the bracket with the chosen settings, then links to its seeding', async () => {
        renderPassPage(passPage(null), passPage({ public_id: 'evt-abc', status: 'draft' }));
        post.mockResolvedValue({ data: { public_id: 'evt-abc', status: 'draft' } });
        const form = await openCreateForm();

        fireEvent.change(within(form).getByRole('combobox', { name: 'Best of' }), { target: { value: '5' } });
        fireEvent.click(within(form).getByRole('checkbox', { name: 'Finals are a different best of' }));
        fireEvent.change(within(form).getByRole('combobox', { name: 'Finals best of' }), { target: { value: '7' } });
        fireEvent.change(within(form).getByLabelText('Start time'), { target: { value: '18:30' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Create bracket' }));

        expect(await screen.findByRole('link', { name: 'Seed bracket' })).toHaveAttribute(
            'href',
            '/host/events/evt-abc/seeding',
        );
        expect(post).toHaveBeenCalledWith('/admin/passes/events/e1/bracket', {
            format: 'single_elim',
            best_of: 5,
            final_best_of: 7,
            starts_at: new Date('2026-12-12T18:30').toISOString(),
        });
    });

    test("shows the backend's reason when the bracket can't be created", async () => {
        renderPassPage(passPage(null));
        post.mockRejectedValue({
            response: { status: 409, data: { detail: 'This listed LAN already has a bracket.' } },
        });
        const form = await openCreateForm();

        fireEvent.change(within(form).getByLabelText('Start time'), { target: { value: '18:30' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Create bracket' }));

        expect(await within(form).findByRole('alert')).toHaveTextContent('This listed LAN already has a bracket.');
    });

    test('links a draft bracket to its seeding and not yet to the public page', async () => {
        renderPassPage(passPage({ public_id: 'evt-abc', status: 'draft' }));

        expect(await screen.findByRole('link', { name: 'Seed bracket' })).toHaveAttribute(
            'href',
            '/host/events/evt-abc/seeding',
        );
        expect(screen.queryByRole('button', { name: 'Create bracket' })).toBeNull();
        expect(screen.queryByRole('link', { name: 'View bracket' })).toBeNull();
    });

    test('links a published bracket to its public page', async () => {
        renderPassPage(passPage({ public_id: 'evt-abc', status: 'published' }));

        expect(await screen.findByRole('link', { name: 'View bracket' })).toHaveAttribute('href', '/brackets/evt-abc');
        expect(screen.queryByRole('link', { name: 'Seed bracket' })).toBeNull();
    });
});

describe("Pass page bracket's finals best of", () => {
    test('follows hosted event creation: a different finals best of has to differ', async () => {
        renderPassPage(passPage(null));
        const form = await openCreateForm();

        fireEvent.click(within(form).getByRole('checkbox', { name: 'Finals are a different best of' }));
        const finals = within(form).getByRole('combobox', { name: 'Finals best of' });
        expect(
            within(finals)
                .getAllByRole('option')
                .map((option) => option.textContent),
        ).toEqual(['Finals: best of 1', 'Finals: best of 3', 'Finals: best of 5', 'Finals: best of 7']);
        fireEvent.change(finals, { target: { value: '3' } });
        fireEvent.change(within(form).getByLabelText('Start time'), { target: { value: '18:30' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Create bracket' }));

        expect(within(form).getByRole('alert')).toHaveTextContent(
            'Pick a different best of for the finals, or untick the box',
        );
        expect(post).not.toHaveBeenCalled();
    });
});
