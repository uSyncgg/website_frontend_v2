import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ManageEvent, EventOverview } from './ManageEvent';
import { PublicBracket } from './PublicBracket';
import { EventDashboard } from './EventDashboard';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, bracketSummary, apiGetFrom, page } from 'test/bracketFixtures';

// Paid-Out is its own Event Stage (#261): the API's stage says so, and money.paidOutAt only dates it.

const host = { type: 'host', username: 'HostCo', public_id: 'hostpub', bracket_hosting: true };
jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: host, profiles: [host], switchProfile: jest.fn() }),
    useAuth: () => ({ session: null }),
}));
jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const get = apiClient.get as jest.Mock;

const paidOut = (id: string, overrides: Record<string, unknown> = {}) =>
    bracketEvent({
        id,
        stage: 'paid_out',
        registrationOpen: false,
        entrants: [bracketEntrant('e1', 'Zyphr'), bracketEntrant('e2', 'Kova')],
        money: {
            prizeFunding: 'entry_funded',
            entryFeeCents: 1000,
            hostCutBps: 1000,
            platformFeeBps: 500,
            payoutStructure: [7000, 3000],
            paidOutAt: '2030-01-03T19:00:00Z',
        },
        standings: [
            { entrantId: 'e1', placement: 1, prizeCents: 1197 },
            { entrantId: 'e2', placement: 2, prizeCents: 513 },
        ],
        ...overrides,
    });

const serve = (event: ReturnType<typeof bracketEvent>) =>
    get.mockImplementation(
        apiGetFrom({ [`/brackets/${event.id}`]: event, '/brackets/meta': { games: [], formats: [] } }),
    );

beforeEach(() => {
    get.mockReset();
});

describe("A paid-out event's public page", () => {
    it('shows the Paid out stage, the prizes won and when they were paid', async () => {
        serve(paidOut('evt-paid-public'));

        render(
            <MemoryRouter initialEntries={['/brackets/evt-paid-public']}>
                <Routes>
                    <Route path="/brackets/:eventId" element={<PublicBracket />} />
                </Routes>
            </MemoryRouter>,
        );

        expect(await screen.findByText('Paid out')).toBeInTheDocument();
        expect(screen.getByText('Prizes paid out')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Final standings' })).toBeInTheDocument();
        expect(screen.getByText('$11.97')).toBeInTheDocument();
        expect(screen.getByText('$5.13')).toBeInTheDocument();
    });
});

describe('Managing a paid-out event', () => {
    it('shows the Paid out stage and offers nothing that would change it', async () => {
        serve(paidOut('evt-paid-manage', { canManage: true, isEventOwner: true, viewerEntrantId: null }));

        render(
            <MemoryRouter initialEntries={['/host/events/evt-paid-manage']}>
                <Routes>
                    <Route path="/host/events/:eventId" element={<ManageEvent />}>
                        <Route index element={<EventOverview />} />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );

        expect(await screen.findByRole('link', { name: 'See final bracket' })).toBeInTheDocument();
        expect(screen.getByText('Paid out')).toBeInTheDocument();
        expect(screen.getByText(/Prizes and your share have been paid out to wallets/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Reopen registration' })).toBeDisabled();
        expect(
            screen.getByText('Registration closed automatically when the bracket was published.'),
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Cancel event' })).toBeNull();
    });
});

describe('The dashboard', () => {
    it('archives a paid-out event', async () => {
        const archived = bracketSummary({
            id: 'evt-paid-dash',
            name: 'Paid Cup',
            canManage: true,
            isEventOwner: true,
            viewerEntrantId: null,
            viewerEntrantName: null,
            stage: 'paid_out',
            winner: 'Zyphr',
        });
        get.mockImplementation(apiGetFrom({ '/brackets/hosting': page([archived]), '/brackets/entered': page([]) }));

        render(
            <MemoryRouter initialEntries={['/dashboard']}>
                <EventDashboard />
            </MemoryRouter>,
        );

        expect(await screen.findByText('No events yet')).toBeInTheDocument();
        expect(screen.queryByText('Paid Cup')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Archived' }));
        expect(await screen.findByText('Paid Cup')).toBeInTheDocument();
    });
});
