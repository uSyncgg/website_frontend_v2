import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ManageEvent, EventOverview } from './ManageEvent';
import apiClient from 'services/apiClient';
import { bracketEvent, apiGetFrom } from 'test/bracketFixtures';

// A host can delay the start only before the bracket is Live (#260): the server refuses it from then on.
// A listed LAN's bracket keeps its delay once Live: its stages are #170's.

jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: null, profiles: [] }),
    useAuth: () => ({ session: null }),
}));
jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const get = apiClient.get as jest.Mock;

const managedEvent = (stage: string, listedLan: boolean) =>
    bracketEvent({
        id: `evt-${stage}-${listedLan}`,
        stage,
        listedLan,
        canManage: true,
        isEventOwner: !listedLan,
        viewerEntrantId: null,
    });

const renderOverview = (stage: string, { listedLan = false } = {}) => {
    const event = managedEvent(stage, listedLan);
    get.mockImplementation(
        apiGetFrom({ [`/brackets/${event.id}`]: event, '/brackets/meta': { games: [], formats: [] } }),
    );
    render(
        <MemoryRouter initialEntries={[`/host/events/${event.id}`]}>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route index element={<EventOverview />} />
                </Route>
            </Routes>
        </MemoryRouter>,
    );
};

beforeEach(() => {
    get.mockReset();
});

describe("Delaying a hosted event's start", () => {
    it.each(['registration', 'closed', 'seeding'])('is offered in %s', async (stage) => {
        renderOverview(stage);

        expect(await screen.findByRole('button', { name: /Delay start/ })).toBeEnabled();
    });

    it.each(['live', 'complete', 'cancelled'])('is not offered in %s', async (stage) => {
        renderOverview(stage);

        expect(await screen.findByRole('heading', { name: 'Start time' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Delay start/ })).toBeNull();
    });

    it.each(['seeding', 'live'])("is still offered on a listed LAN's bracket in %s", async (stage) => {
        renderOverview(stage, { listedLan: true });

        expect(await screen.findByRole('button', { name: /Delay start/ })).toBeEnabled();
    });
});
