import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { ManageEvent, EventOverview } from './ManageEvent';
import apiClient from 'services/apiClient';
import { bracketEvent, apiGetFrom } from 'test/bracketFixtures';
import { renderPages } from 'test/renderPages';

// The server decides whether the signed in account can delete the event (canDelete), so the page only shows
// Delete when it would work (#279).

jest.mock('hooks', () => ({
    useCurrentUser: () => ({ defaultProfile: null, profiles: [] }),
    useAuth: () => ({ session: null }),
}));
jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const get = jest.mocked(apiClient.get);
const remove = jest.mocked(apiClient.delete);

const HINT = /only delete an event once it's cancelled/;

const renderOverview = async (overrides: Record<string, unknown>) => {
    const id = `evt-${overrides.stage}-${overrides.canDelete}-${overrides.isEventOwner ?? true}`;
    const event = bracketEvent({
        id,
        canManage: true,
        isEventOwner: true,
        viewerEntrantId: null,
        ...overrides,
    });
    get.mockImplementation(apiGetFrom({ [`/brackets/${id}`]: event, '/brackets/meta': { games: [], formats: [] } }));
    renderPages(
        <Routes>
            <Route path="/host/events/:eventId" element={<ManageEvent />}>
                <Route index element={<EventOverview />} />
            </Route>
            <Route path="*" element={<p>Left the event</p>} />
        </Routes>,
        [`/host/events/${id}`],
    );
    expect(await screen.findByRole('heading', { name: 'Registration' })).toBeInTheDocument();
};

const deleteButton = () => screen.queryByRole('button', { name: 'Delete event' });

beforeEach(() => {
    get.mockReset();
    remove.mockReset();
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe('Deleting an event from its manage page', () => {
    it('is offered when the server says it would work, and deletes it', async () => {
        jest.spyOn(window, 'confirm').mockReturnValue(true);
        remove.mockResolvedValue({ data: '' });
        await renderOverview({ stage: 'cancelled', canDelete: true });

        expect(screen.queryByText(HINT)).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Delete event' }));

        await waitFor(() => expect(remove).toHaveBeenCalledWith('/brackets/evt-cancelled-true-true'));
        expect(await screen.findByText('Left the event')).toBeInTheDocument();
    });

    it("doesn't ask about unsaved text, which goes with the event", async () => {
        jest.spyOn(window, 'confirm').mockReturnValue(true);
        remove.mockResolvedValue({ data: '' });
        await renderOverview({ stage: 'registration', canDelete: true });
        fireEvent.change(screen.getByLabelText('Event name'), { target: { value: 'Cash Cup' } });

        fireEvent.click(screen.getByRole('button', { name: 'Delete event' }));
        expect(await screen.findByText('Left the event')).toBeInTheDocument();
    });

    it.each(['registration', 'live', 'cancelled'])(
        "isn't offered to the owner in %s when the server would refuse it, and a hint says why",
        async (stage) => {
            await renderOverview({ stage, canDelete: false });

            expect(deleteButton()).toBeNull();
            expect(screen.getByText(HINT)).toHaveTextContent(
                "You can only delete an event once it's cancelled, and only if it never went live and never took any money.",
            );
        },
    );

    it("isn't offered to an event admin, who gets no hint", async () => {
        await renderOverview({ stage: 'cancelled', canDelete: false, isEventOwner: false });

        expect(deleteButton()).toBeNull();
        expect(screen.queryByText(HINT)).toBeNull();
    });
});
