import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { settle } from 'test/settle';
import { CreateEvent } from './CreateEvent';
import { createEvent } from 'services/brackets';

// Duplicating an event (?from=<id>) loads its money settings into the form exactly as saved.

const host = { type: 'host', username: 'HostCo', public_id: 'hostpub', bracket_hosting: true };

jest.mock('hooks', () => ({
    useCurrentUser: () => ({ profiles: [host], defaultProfile: host }),
    useAuth: () => ({ session: { access_token: 't' } }),
}));

const META = {
    games: [{ key: 'cs2', name: 'CS2', modes: [], titles: [] }],
    formats: [
        {
            key: 'single_elim',
            label: 'Single Elimination',
            description: 'Lose once and you are out.',
            hasFinal: true,
            minEntrants: 2,
        },
    ],
};

const mockTemplate = {
    name: 'Money Cup',
    eventType: 'lan',
    venue: 'Columbus, OH',
    gameKey: 'cs2',
    format: 'single_elim',
    teamSize: '1v1',
    bestOf: 3,
    maxEntrants: 16,
    startsAt: '2026-12-01T20:00:00Z',
    money: {
        entryFeeCents: 550,
        prizeFunding: 'guaranteed',
        guaranteeCents: 4000,
        hostCutBps: null,
        payoutStructure: [7000, 3000],
    },
};

const mockOldLeague = { ...mockTemplate, eventType: 'league', venue: '' };

jest.mock('services/brackets', () => ({
    ...jest.requireActual('services/brackets'),
    createEvent: jest.fn().mockResolvedValue(null),
    useBracketMeta: () => META,
    useHostEvent: (id) => ({ old: mockTemplate, 'old-league': mockOldLeague })[id] ?? null,
}));

jest.mock('services/wallet', () => ({
    ...jest.requireActual('services/wallet'),
    useWallet: () => ({ wallet: { totalCents: 5000, frozen: false } }),
}));

it('loads the entry fee and guaranteed prize as saved, and sends them back unchanged', async () => {
    render(
        <MemoryRouter initialEntries={['/host/events/new?profile=hostpub&from=old']}>
            <CreateEvent />
        </MemoryRouter>,
    );
    expect(screen.getByLabelText('Entry fee per player')).toHaveValue('5.50');
    expect(screen.getByLabelText('Guaranteed prize pool')).toHaveValue('40');
    fireEvent.click(screen.getByRole('button', { name: 'Create event' }));
    expect(createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
            entryFeeCents: 550,
            prizeFunding: 'guaranteed',
            guaranteeCents: 4000,
            payoutStructure: [7000, 3000],
            entryFee: '$5.50',
        }),
    );
    await settle();
});

it('asks for the event type when duplicating a league, since leagues can no longer be posted', () => {
    render(
        <MemoryRouter initialEntries={['/host/events/new?profile=hostpub&from=old-league']}>
            <CreateEvent />
        </MemoryRouter>,
    );
    expect(screen.getByLabelText('Event name')).toHaveValue('Money Cup');
    expect(screen.getByLabelText('Event type')).toHaveValue('');
});
