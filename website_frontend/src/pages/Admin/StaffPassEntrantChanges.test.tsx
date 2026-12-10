import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type { StaffPassBracket, StaffPassEntrant, StaffPassEntrantsOut, StaffPassEventOut } from 'services/staffPasses';
import { settle } from 'test/settle';
import { StaffPassEvent } from './StaffPassEvent';

jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;
const patch = apiClient.patch as jest.Mock;
const remove = apiClient.delete as jest.Mock;

const ENTRANTS_URL = '/admin/passes/events/e1/bracket/entrants';
const draft: StaffPassBracket = { public_id: 'evt-abc', status: 'draft' };

const passPage = (bracket: StaffPassBracket): StaffPassEventOut => ({
    generated_at: '2026-12-09T12:00:00Z',
    event: { id: 'e1', name: 'Basai Crown Series', date: 'Dec 12-14, 2026', path: '/basai-crown-series' },
    pass_tiers: [],
    shared_pass_capacities: [],
    pass_orders: [],
    bracket,
});

const alpha: StaffPassEntrant = {
    id: 'n1',
    source: 'pass_order',
    pass_order_id: 'o1',
    name: 'Alpha',
    purchased_name: 'Alpha',
    gamertags: ['Ace', 'Bolt'],
    excluded: false,
};
const bravo: StaffPassEntrant = {
    id: 'n2',
    source: 'pass_order',
    pass_order_id: 'o2',
    name: 'Bravo',
    purchased_name: 'Bravo',
    gamertags: [],
    excluded: true,
};
const charlie: StaffPassEntrant = {
    id: 'n3',
    source: 'hand_added',
    pass_order_id: null,
    name: 'Charlie',
    purchased_name: null,
    gamertags: ['Cobra'],
    excluded: false,
};

const listOf = (entrants: StaffPassEntrant[], bracket: StaffPassBracket = draft): StaffPassEntrantsOut => ({
    bracket,
    team_size: 2,
    entrants,
    possible_duplicates: [],
});

const renderPassPage = (entrants: StaffPassEntrantsOut) => {
    get.mockImplementation((path: string) => {
        if (path === '/admin/passes/events/e1') return Promise.resolve({ data: passPage(entrants.bracket) });
        if (path === ENTRANTS_URL) return Promise.resolve({ data: entrants });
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

const entrantRow = async (name: string) => {
    const table = await screen.findByRole('table', { name: 'Entrants' });
    const row = within(table)
        .getAllByRole('row')
        .find((candidate) => within(candidate).queryByRole('rowheader')?.textContent?.startsWith(name));
    if (!row) throw new Error(`no row for ${name}`);
    return row;
};

const rowNames = async () => {
    const table = await screen.findByRole('table', { name: 'Entrants' });
    return within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getByRole('rowheader').textContent);
};

// Clicks, then lets the change it starts answer inside act().
const click = async (element: HTMLElement) => {
    userEvent.click(element);
    await settle();
    await settle();
};

const expectRows = (names: string[]) => waitFor(async () => expect(await rowNames()).toEqual(names));

beforeEach(() => {
    get.mockReset();
    post.mockReset();
    patch.mockReset();
    remove.mockReset();
});

describe('Pass page entrant changes', () => {
    test('adds a team by hand with optional gamertags', async () => {
        renderPassPage(listOf([alpha]));
        const added: StaffPassEntrant = { ...charlie, name: 'Delta', gamertags: ['Dash'] };
        post.mockResolvedValue({ data: listOf([alpha, added]) });
        const form = await screen.findByRole('form', { name: 'Add a team' });

        await userEvent.type(within(form).getByLabelText('Team name'), 'Delta');
        await userEvent.type(within(form).getByLabelText('Gamertag 1'), 'Dash');
        await click(within(form).getByRole('button', { name: 'Add team' }));

        expect(post).toHaveBeenCalledWith(ENTRANTS_URL, { name: 'Delta', gamertags: ['Dash'] });
        await expectRows(['Alpha', 'Delta']);
        expect(within(form).getByLabelText('Team name')).toHaveValue('');
    });

    test("edits an entrant's name and gamertags", async () => {
        renderPassPage(listOf([alpha]));
        patch.mockResolvedValue({ data: listOf([{ ...alpha, name: 'Alpha Esports', gamertags: ['Ace', 'Sub'] }]) });
        const row = await entrantRow('Alpha');

        await click(within(row).getByRole('button', { name: 'Edit' }));
        const name = within(row).getByLabelText('Team name');
        await userEvent.clear(name);
        await userEvent.type(name, 'Alpha Esports');
        const second = within(row).getByLabelText('Gamertag 2');
        await userEvent.clear(second);
        await userEvent.type(second, 'Sub');
        await click(within(row).getByRole('button', { name: 'Save' }));

        expect(patch).toHaveBeenCalledWith(`${ENTRANTS_URL}/n1`, {
            name: 'Alpha Esports',
            gamertags: ['Ace', 'Sub'],
        });
        await expectRows(['Alpha EsportsBought as: Alpha']);
    });

    test('sends only what changed, so a name edit keeps the gamertags', async () => {
        renderPassPage(listOf([alpha]));
        patch.mockResolvedValue({ data: listOf([{ ...alpha, name: 'Alpha Esports' }]) });
        const row = await entrantRow('Alpha');

        await click(within(row).getByRole('button', { name: 'Edit' }));
        await userEvent.type(within(row).getByLabelText('Team name'), ' Esports');
        await click(within(row).getByRole('button', { name: 'Save' }));

        expect(patch).toHaveBeenCalledWith(`${ENTRANTS_URL}/n1`, { name: 'Alpha Esports' });
    });

    test('removes a hand-added team, and offers no remove for a pass order entrant', async () => {
        renderPassPage(listOf([alpha, charlie]));
        remove.mockResolvedValue({ data: listOf([alpha]) });

        expect(within(await entrantRow('Alpha')).queryByRole('button', { name: 'Remove' })).toBeNull();
        await click(within(await entrantRow('Charlie')).getByRole('button', { name: 'Remove' }));

        expect(remove).toHaveBeenCalledWith(`${ENTRANTS_URL}/n3`);
        await expectRows(['Alpha']);
    });

    test('excludes and includes a pass order entrant, and offers no exclude for a hand-added team', async () => {
        renderPassPage(listOf([alpha, bravo, charlie]));
        patch.mockResolvedValueOnce({ data: listOf([{ ...alpha, excluded: true }, bravo, charlie]) });

        expect(within(await entrantRow('Charlie')).queryByRole('button', { name: 'Exclude' })).toBeNull();
        await click(within(await entrantRow('Alpha')).getByRole('button', { name: 'Exclude' }));

        expect(patch).toHaveBeenLastCalledWith(`${ENTRANTS_URL}/n1`, { excluded: true });
        expect(await within(await entrantRow('Alpha')).findByText('Excluded')).toBeInTheDocument();

        patch.mockResolvedValueOnce({
            data: listOf([{ ...alpha, excluded: true }, { ...bravo, excluded: false }, charlie]),
        });
        await click(within(await entrantRow('Bravo')).getByRole('button', { name: 'Include' }));

        expect(patch).toHaveBeenLastCalledWith(`${ENTRANTS_URL}/n2`, { excluded: false });
        expect(await within(await entrantRow('Bravo')).findByRole('button', { name: 'Exclude' })).toBeInTheDocument();
    });

    test("shows the backend's reason when a change is refused", async () => {
        renderPassPage(listOf([alpha]));
        post.mockRejectedValue({
            response: { status: 409, data: { detail: 'Another entrant is already called Alpha.' } },
        });
        const form = await screen.findByRole('form', { name: 'Add a team' });

        await userEvent.type(within(form).getByLabelText('Team name'), 'alpha');
        await click(within(form).getByRole('button', { name: 'Add team' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Another entrant is already called Alpha.');
        await expectRows(['Alpha']);
    });

    test('highlights a pass order entrant that may duplicate another team', async () => {
        const numbered: StaffPassEntrant = { ...alpha, id: 'n4', name: 'Charlie (2)', purchased_name: 'Charlie' };
        renderPassPage({
            ...listOf([charlie, numbered]),
            possible_duplicates: [{ entrant_id: 'n4', duplicate_of: 'Charlie' }],
        });

        const row = await entrantRow('Charlie (2)');

        expect(within(row).getByText('Possible duplicate of Charlie')).toBeInTheDocument();
        expect(within(await entrantRow('Charlie')).queryByText(/Possible duplicate/)).toBeNull();
    });

    test('is locked once the bracket is published', async () => {
        const published: StaffPassBracket = { public_id: 'evt-abc', status: 'published' };
        renderPassPage(listOf([alpha, bravo, charlie], published));

        const section = await screen.findByRole('region', { name: 'Entrants' });
        await within(section).findByRole('table', { name: 'Entrants' });

        expect(within(section).queryByRole('button')).toBeNull();
        expect(within(section).queryByRole('form', { name: 'Add a team' })).toBeNull();
        expect(within(section).getByText(/entrants can't change/)).toBeInTheDocument();
    });
});
