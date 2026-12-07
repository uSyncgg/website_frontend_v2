import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { CreateEvent } from './CreateEvent';

// The money preview: the Event Pool breakdown if a 1v1 event fills its default 16 spots. It only
// shows amounts for money settings that pass their checks.

const host = { type: 'host', username: 'HostCo', public_id: 'hostpub', bracket_hosting: true };

jest.mock('hooks', () => ({
    useCurrentUser: () => ({ profiles: [host], defaultProfile: host }),
    useAuth: () => ({ session: { access_token: 't' } }),
}));

jest.mock('services/brackets', () => ({
    ...jest.requireActual('services/brackets'),
    createEvent: jest.fn().mockResolvedValue(null),
    useBracketMeta: () => ({
        games: [{ key: 'cs2', name: 'CS2', modes: [], titles: [] }],
        formats: [
            {
                key: 'single_elim',
                label: 'Single Elimination',
                description: 'Lose once.',
                hasFinal: true,
                minEntrants: 2,
            },
        ],
    }),
}));

jest.mock('services/wallet', () => ({
    ...jest.requireActual('services/wallet'),
    useWallet: () => ({ wallet: { totalCents: 50000, frozen: false } }),
}));

const renderWithEntryFee = (fee) => {
    render(
        <MemoryRouter initialEntries={['/host/events/new?profile=hostpub&type=league&game=CS2']}>
            <CreateEvent />
        </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Entry fee (uSync wallets)' }));
    fireEvent.change(screen.getByLabelText('Entry fee per player'), { target: { value: fee } });
};

// 16 players x $5: Event Pool $80.00, Platform Fee $4.00 (5%).
it("labels uSync's share of a guaranteed event as the Platform Fee", () => {
    renderWithEntryFee('5');
    fireEvent.click(screen.getByRole('radio', { name: 'Guaranteed by me' }));
    fireEvent.change(screen.getByLabelText('Guaranteed prize pool'), { target: { value: '100' } });
    expect(screen.getByText(/\$80\.00 paid in, Platform Fee \$4\.00, you \$76\.00\./)).toBeInTheDocument();
    expect(screen.queryByText(/uSync \$/)).not.toBeInTheDocument();
});

it("labels uSync's share of an entry-funded event as the Platform Fee", () => {
    renderWithEntryFee('5');
    fireEvent.click(screen.getByRole('radio', { name: 'From entry fees' }));
    // host cut 10% of $76.00 = $7.60, prize pool $68.40
    expect(
        screen.getByText(/\$80\.00 paid in, Platform Fee \$4\.00, you \$7\.60, prize pool \$68\.40\./),
    ).toBeInTheDocument();
    expect(screen.getByText('$34.20')).toBeInTheDocument(); // 1st: 50% of $68.40
});

it('hides placement amounts while the host cut is invalid', () => {
    renderWithEntryFee('5');
    fireEvent.click(screen.getByRole('radio', { name: 'From entry fees' }));
    fireEvent.change(screen.getByLabelText('Your cut of the entry fees (%)'), { target: { value: '60' } });
    expect(screen.queryByText('$34.20')).not.toBeInTheDocument();
    expect(screen.queryByText('$38.00')).not.toBeInTheDocument(); // 50% of $76.00, as if the cut were 0
});

it('hides the preview while the Entry Fee is invalid', () => {
    renderWithEntryFee('abc');
    fireEvent.click(screen.getByRole('radio', { name: 'Guaranteed by me' }));
    fireEvent.change(screen.getByLabelText('Guaranteed prize pool'), { target: { value: '100' } });
    expect(screen.queryByText(/Prize pool \$100\.00/)).not.toBeInTheDocument();
    expect(screen.queryByText('$50.00')).not.toBeInTheDocument(); // 1st: 50% of the guarantee
});
