import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PublicBracket } from './PublicBracket';
import { MatchPage } from './MatchPage';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, builtMatch, apiGetFrom } from 'test/bracketFixtures';

// uSync staff run a listed LAN's bracket from its match pages, and everyone sees its placements (#154).

jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: null, profiles: [] }),
    useAuth: () => ({ session: null }),
}));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

// jsdom has no ResizeObserver, which the drawn bracket uses to size itself.
class NoResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}
beforeAll(() => {
    globalThis.ResizeObserver = NoResizeObserver;
});

const lanTeam = (id: string, name: string) =>
    bracketEntrant(id, name, { captain: '', teamId: null, teamName: null, gamertags: [] });

const readyMatch = {
    state: 'ready',
    reportedBy: [],
    issues: [],
    canAct: false,
    canReport: false,
    canReportNoShow: false,
    canDispute: false,
    noShowUnlocksAt: null,
    disputeClosesAt: null,
    chatId: null,
};

const listedEvent = (overrides: Record<string, unknown>) =>
    bracketEvent({
        id: 'evt-lan',
        name: 'Basai Crown Series',
        eventType: 'lan',
        teamSize: '4v4',
        registrationOpen: false,
        stage: 'live',
        listedLan: true,
        viewerEntrantId: null,
        viewerCanAct: false,
        entrants: [lanTeam('e1', 'Alpha'), lanTeam('e2', 'Bravo')],
        bracket: {
            status: 'published',
            format: 'single_elim',
            seeds: ['e1', 'e2'],
            built: {
                rounds: [[builtMatch('r0m0', 0, 0, 'e1', 'e2')]],
                champion: null,
                placements: null,
                progress: { done: 0, total: 1 },
            },
            matches: { r0m0: readyMatch },
        },
        ...overrides,
    });

const renderAt = (path: string) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/brackets/:eventId" element={<PublicBracket />} />
                <Route path="/brackets/:eventId/matches/:matchId" element={<MatchPage />} />
            </Routes>
        </MemoryRouter>,
    );

describe("A listed LAN bracket's play", () => {
    it('lets staff decide a match, with no link to the event issue queue', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': listedEvent({ canManage: true }) }));

        renderAt('/brackets/evt-lan/matches/r0m0');

        expect(await screen.findByRole('button', { name: 'Decide this match' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Queue/ })).toBeNull();
    });

    it('still links a hosted event manager to the queue', async () => {
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': listedEvent({ canManage: true, listedLan: false }) }));

        renderAt('/brackets/evt-lan/matches/r0m0');

        expect(await screen.findByRole('link', { name: /Queue/ })).toHaveAttribute(
            'href',
            '/host/events/evt-lan/queue',
        );
    });

    it('shows the final placements once the bracket is complete', async () => {
        const complete = listedEvent({
            stage: 'complete',
            standings: [
                { entrantId: 'e2', placement: 1, prizeCents: null },
                { entrantId: 'e1', placement: 2, prizeCents: null },
            ],
        });
        get.mockImplementation(apiGetFrom({ '/brackets/evt-lan': complete }));

        renderAt('/brackets/evt-lan');
        fireEvent.click(await screen.findByRole('button', { name: 'Event info' }));

        expect(screen.getByRole('heading', { name: 'Final standings' })).toBeInTheDocument();
        // Placements are the list items that start with one ("1st"); the Teams list's don't.
        expect(
            screen
                .getAllByRole('listitem')
                .map((item) => item.textContent)
                .filter((text) => /^\d/.test(text ?? '')),
        ).toEqual(['1stBravo', '2ndAlpha']);
    });
});
