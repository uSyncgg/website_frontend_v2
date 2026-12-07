import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PublicBracket } from './PublicBracket';
import apiClient from 'services/apiClient';
import { clearWallet } from 'services/wallet';
import { bracketEvent, bracketEntrant, apiGetFrom } from 'test/bracketFixtures';

const mockProfile = { type: 'player', username: 'Ace', public_id: 'p-ace' };
jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: mockProfile, profiles: [mockProfile] }),
    useAuth: () => ({ session: { access_token: 't' } }),
}));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;

const team = {
    public_id: 't-duo', name: 'Duo', my_role: 'captain', owner: mockProfile,
    games: [{ key: 'call_of_duty', name: 'Call of Duty' }],
    members: [
        { public_id: 'p-ace', username: 'Ace', role: 'captain' },
        { public_id: 'p-bee', username: 'Bee', role: 'player' },
        { public_id: 'p-cee', username: 'Cee', role: 'player' },
    ],
};
// $5.00 a player in a 2v2, so a team's entry costs $10.00.
const feeEvent = bracketEvent({ id: 'evt', name: 'Duos Cup', teamSize: '2v2', entrants: [], viewerEntrantId: null, money: { entryFeeCents: 500 } });
const freeEvent = bracketEvent({ id: 'evt', name: 'Duos Cup', teamSize: '2v2', entrants: [], viewerEntrantId: null });
const entered = (event: object) => ({
    ...event, viewerEntrantId: 'e-duo',
    entrants: [bracketEntrant('e-duo', 'Duo', { teamId: 't-duo', players: team.members.slice(0, 2) })],
});

const openDialog = async (event: object, wallet: object = { totalCents: 5000, frozen: false }) => {
    get.mockImplementation(apiGetFrom({ '/brackets/evt': event, '/teams/me': [team], '/wallet': wallet }));
    render(
        <MemoryRouter initialEntries={['/brackets/evt']}>
            <Routes><Route path="/brackets/:eventId" element={<PublicBracket />} /></Routes>
        </MemoryRouter>
    );
    fireEvent.click((await screen.findAllByRole('button', { name: /^Sign up/ }))[0]);
    const dialog = within(await screen.findByRole('dialog', { name: 'Sign up for Duos Cup' }));
    await dialog.findByRole('radio', { name: /Duo/ });
    return dialog;
};

const fillIn = (dialog: Awaited<ReturnType<typeof openDialog>>) => {
    fireEvent.click(dialog.getByRole('radio', { name: /Duo/ }));
    fireEvent.click(dialog.getByRole('checkbox', { name: /Ace/ }));
    fireEvent.click(dialog.getByRole('checkbox', { name: /Bee/ }));
    fireEvent.change(dialog.getByLabelText('Contact email'), { target: { value: 'ace@example.com' } });
};

describe('Registration', () => {
    beforeEach(() => clearWallet());

    it('registers a team in a free event and shows its entry', async () => {
        const dialog = await openDialog(freeEvent);
        post.mockResolvedValue({ data: entered(freeEvent) });
        fillIn(dialog);
        fireEvent.click(dialog.getByRole('button', { name: 'Sign up' }));

        expect(await screen.findByText(/You're signed up as/)).toHaveTextContent('Duo');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(post).toHaveBeenCalledTimes(1);
        expect(post).toHaveBeenCalledWith('/brackets/evt/registration', {
            teamId: 't-duo', players: ['p-ace', 'p-bee'], email: 'ace@example.com', answers: {}, pass: null, payMode: null,
        });
    });

    it('pays the whole team\'s entry fee from the captain\'s wallet, then refreshes it', async () => {
        const dialog = await openDialog(feeEvent);
        post.mockResolvedValue({ data: entered(feeEvent) });
        fillIn(dialog);
        expect(dialog.getByText('Entry fee: $5.00 per player ($10.00 a team)')).toBeInTheDocument();
        expect(await dialog.findByText(/Your wallet: \$50\.00/)).toBeInTheDocument();
        const walletReads = () => get.mock.calls.filter(([path]) => path === '/wallet').length;
        const before = walletReads();
        fireEvent.click(dialog.getByRole('button', { name: 'Sign up & pay $10.00' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(post).toHaveBeenCalledWith('/brackets/evt/registration', expect.objectContaining({ players: ['p-ace', 'p-bee'], payMode: 'team' }));
        expect(walletReads()).toBe(before + 1);
    });

    it("won't let a captain pay for the team from a wallet that's one cent short, but lets each player pay their own", async () => {
        const dialog = await openDialog(feeEvent, { totalCents: 999, frozen: false });
        post.mockResolvedValue({ data: entered(feeEvent) });
        fillIn(dialog);
        expect(await dialog.findByText(/That's not enough/)).toBeInTheDocument();
        expect(dialog.getByRole('button', { name: 'Sign up & pay $10.00' })).toBeDisabled();

        fireEvent.click(dialog.getByRole('radio', { name: /Each player pays their own/ }));
        fireEvent.click(dialog.getByRole('button', { name: 'Sign up & take entry fees' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(post).toHaveBeenCalledWith('/brackets/evt/registration', expect.objectContaining({ payMode: 'each' }));
    });

    it("won't pay from a frozen wallet, however much is in it", async () => {
        const dialog = await openDialog(feeEvent, { totalCents: 5000, frozen: true });
        fillIn(dialog);
        expect(await dialog.findByText(/It's frozen/)).toBeInTheDocument();
        expect(dialog.getByRole('button', { name: 'Sign up & pay $10.00' })).toBeDisabled();
    });

    it('says what is missing and registers nothing', async () => {
        const dialog = await openDialog(freeEvent);
        fireEvent.click(dialog.getByRole('button', { name: 'Sign up' }));
        expect(dialog.getByText('Fill in: a team you can enter, email.')).toBeInTheDocument();
        expect(post).not.toHaveBeenCalled();
    });

    it('keeps the form open with the reason when a teammate has no Auto-Pay, and lets the captain ask for it', async () => {
        const dialog = await openDialog(feeEvent);
        post.mockRejectedValueOnce({ response: { status: 409, data: { detail: 'Bee needs Auto-Pay turned on' } } });
        fillIn(dialog);
        fireEvent.click(dialog.getByRole('radio', { name: /Each player pays their own/ }));
        fireEvent.click(dialog.getByRole('button', { name: 'Sign up & take entry fees' }));
        expect(await dialog.findByText('Bee needs Auto-Pay turned on')).toBeInTheDocument();
        expect(dialog.getByLabelText('Contact email')).toHaveValue('ace@example.com');

        post.mockResolvedValueOnce({ status: 204, data: '' });
        fireEvent.click(dialog.getByRole('button', { name: 'Ask my teammates to turn on Auto-Pay' }));
        expect(await dialog.findByText(/^Asked\./)).toBeInTheDocument();
        // Only the teammate is asked: the captain is already agreeing by signing up.
        expect(post).toHaveBeenLastCalledWith('/brackets/evt/auto-pay-requests', { teamId: 't-duo', players: ['p-bee'] });
    });
});
