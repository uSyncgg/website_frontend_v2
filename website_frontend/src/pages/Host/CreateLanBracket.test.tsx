import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import apiClient from 'services/apiClient';
import { bracketSummary, page } from 'test/bracketFixtures';
import { apiError } from 'test/fakeEventApi';
import { hostedEvent } from 'test/hostedEvent';
import 'test/noResizeObserver';
import { ownListing } from 'test/ownListings';
import type { OwnListing } from 'test/ownListings';
import { renderPages } from 'test/renderPages';
import type { ApiResponse, ApiSchema } from 'types/api';
import { EventDashboard } from './EventDashboard';
import { EventOverview, ManageEvent } from './ManageEvent';

// The owner of a listed LAN reaches its bracket from their dashboard, or creates it there (#359).

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const get = jest.mocked(apiClient.get);
const post = jest.mocked(apiClient.post);

const profile: ApiSchema<'OwnProfileSummary'> = {
    type: 'host',
    username: 'HostCo',
    public_id: 'hostpub',
    bracket_hosting: true,
};
const me: ApiResponse<'/users/me', 'get'> = { verified: false, default_profile: profile, profiles: [profile] };
const formats: ApiResponse<'/brackets/lan-formats', 'get'> = {
    formats: [
        { key: 'single_elim', label: 'Single Elimination', description: '', hasFinal: true, minEntrants: 2 },
        {
            key: 'groups_double_elim',
            label: 'Groups + Double Elimination',
            description: '',
            hasFinal: true,
            minEntrants: 6,
        },
    ],
};
const created = hostedEvent({
    id: 'evt-new',
    name: 'Island LAN',
    listedLan: true,
    isEventOwner: true,
    stage: 'seeding',
});

// It starts at 11 PM on Friday, January 4 in Honolulu. The seconds are what the form's inputs can't hold.
const sellsPasses = ownListing({ startsAt: '2030-01-05T09:00:30Z', canCreateBracket: true });

const openDashboard = async (listing: OwnListing, hosted = [bracketSummary({ id: 'evt-cup', name: 'Cash Cup' })]) => {
    get.mockImplementation(async (path) => {
        if (path === '/users/me') return { data: me };
        if (path === '/brackets/hosting') return { data: page(hosted) };
        if (path === '/event-drafts') return { data: [] };
        if (path === '/events/listed') return { data: { events: [listing], nextCursor: null } };
        if (path === '/brackets/lan-formats') return { data: formats };
        if (path === '/brackets/meta') return { data: { games: [], formats: [] } };
        if (path === '/brackets/evt-new') return { data: created };
        throw apiError(404, 'Not found.');
    });
    renderPages(
        <CurrentUserProvider>
            <Routes>
                <Route path="/dashboard" element={<EventDashboard />} />
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route index element={<EventOverview />} />
                </Route>
            </Routes>
        </CurrentUserProvider>,
        ['/dashboard?tab=hosting'],
    );
    await screen.findByRole('region', { name: 'Listed events' });
};
const section = () => within(screen.getByRole('region', { name: 'Listed events' }));

const openForm = async (listing: OwnListing) => {
    await openDashboard(listing);
    fireEvent.click(section().getByRole('button', { name: 'Create bracket for Island LAN' }));
    await screen.findByRole('form', { name: 'Create bracket' });
};
const form = () => within(screen.getByRole('form', { name: 'Create bracket' }));
const submit = () => fireEvent.click(form().getByRole('button', { name: 'Create bracket' }));

beforeEach(() => {
    get.mockReset();
    post.mockReset();
});

describe("A listed LAN's card", () => {
    it('links to the bracket it has', async () => {
        await openDashboard(ownListing({ bracketId: 'evt-lan' }));

        expect(section().getByRole('link', { name: 'Manage bracket of Island LAN' })).toHaveAttribute(
            'href',
            '/host/events/evt-lan',
        );
        expect(section().queryByRole('button', { name: /Create bracket/ })).toBeNull();
    });

    it('offers neither when it has none and can have none', async () => {
        await openDashboard(ownListing());

        expect(section().getByText('Island LAN')).toBeInTheDocument();
        expect(section().queryByText(/bracket/i)).toBeNull();
    });

    it('is the only place the LAN shows, as the hosted events are asked for without it', async () => {
        await openDashboard(ownListing({ bracketId: 'evt-lan' }));

        expect(get).toHaveBeenCalledWith('/brackets/hosting', { params: { own_listed: false } });
    });
});

describe("Creating a listed LAN's bracket", () => {
    it("starts with the LAN's own start at the venue, keeps it exactly, and opens the manage page", async () => {
        await openForm(sellsPasses);
        post.mockResolvedValue({ data: { public_id: 'evt-new' } });

        expect(form().getByLabelText('Start date')).toHaveValue('2030-01-04');
        expect(form().getByLabelText('Start time')).toHaveValue('23:00');
        expect(form().getByText(/changing this moves your LAN too/)).toHaveTextContent('Pacific/Honolulu');
        submit();

        expect(await screen.findByRole('navigation', { name: 'Manage event' })).toBeInTheDocument();
        expect(post).toHaveBeenCalledWith('/events/lan/bracket', {
            format: 'single_elim',
            best_of: 3,
            final_best_of: null,
            starts_at: '2030-01-05T09:00:30Z',
        });
    });

    it('takes the settings staff have, and a new start in the timezone of the venue', async () => {
        await openForm(sellsPasses);
        post.mockResolvedValue({ data: { public_id: 'evt-new' } });

        fireEvent.change(form().getByRole('combobox', { name: 'Format' }), { target: { value: 'groups_double_elim' } });
        fireEvent.change(form().getByRole('spinbutton', { name: 'Groups' }), { target: { value: '4' } });
        fireEvent.change(form().getByRole('combobox', { name: 'Group best of' }), { target: { value: '1' } });
        fireEvent.click(form().getByRole('checkbox', { name: 'Finals are a different best of' }));
        fireEvent.change(form().getByLabelText('Start time'), { target: { value: '20:00' } });
        submit();

        await waitFor(() =>
            expect(post).toHaveBeenCalledWith('/events/lan/bracket', {
                format: 'groups_double_elim',
                best_of: 3,
                final_best_of: 5,
                group_count: 4,
                group_best_of: 1,
                starts_at: '2030-01-05T06:00:00.000Z',
            }),
        );
        await screen.findByRole('navigation', { name: 'Manage event' });
    });

    it("doesn't ask for a start once the LAN has begun, as only uSync can move it", async () => {
        await openForm({ ...sellsPasses, stage: 'underway' });
        post.mockResolvedValue({ data: { public_id: 'evt-new' } });

        expect(form().getByText(/^Your LAN started Friday, January 4, 2030/)).toBeInTheDocument();
        expect(form().queryByLabelText('Start date')).toBeNull();
        submit();

        await screen.findByRole('navigation', { name: 'Manage event' });
        expect(post).toHaveBeenCalledWith(
            '/events/lan/bracket',
            expect.objectContaining({ starts_at: '2030-01-05T09:00:30Z' }),
        );
    });

    it("shows the API's reason when it refuses, and can be sent again", async () => {
        await openForm(sellsPasses);
        post.mockRejectedValue(apiError(409, 'This listed LAN already has a bracket.'));

        submit();

        expect(await form().findByRole('alert')).toHaveTextContent('This listed LAN already has a bracket.');
        expect(form().getByRole('button', { name: 'Create bracket' })).toBeEnabled();
    });
});
