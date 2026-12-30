import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import { supabase } from 'services/supabaseClient';
import apiClient from 'services/apiClient';
import { bracketSummary, page } from 'test/bracketFixtures';
import { settle } from 'test/settle';
import type { ApiResponse, ApiSchema } from 'types/api';
import { EventDashboard } from './EventDashboard';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock('services/supabaseClient', () => ({
    supabase: {
        auth: {
            getSession: jest.fn(),
            onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        },
    },
}));

type Me = ApiResponse<'/users/me', 'get'>;
type OwnProfile = Me['profiles'][number];
type Listing = ApiSchema<'OwnListingOut'>;
type ListingsPage = ApiResponse<'/events/listed', 'get'>;

const get = apiClient.get as jest.Mock;
const getSession = supabase.auth.getSession as jest.Mock;

const host: OwnProfile = {
    type: 'host',
    username: 'HostCo',
    public_id: 'hostpub',
    profile_picture: null,
    bracket_hosting: true,
};
const hostingOff: OwnProfile = { ...host, bracket_hosting: false };
const player: OwnProfile = { ...host, type: 'player', username: 'Plays', public_id: 'playpub' };

// 11 PM on Friday in Honolulu is already Saturday in most other timezones.
const lan: Listing = {
    id: 'lan',
    name: 'Island LAN',
    eventType: 'lan',
    game: 'Halo',
    startsAt: '2030-01-05T09:00:00Z',
    endDate: '2030-01-06',
    timezone: 'Pacific/Honolulu',
    stage: 'upcoming',
    path: '/island-lan',
};
const convention: Listing = {
    ...lan,
    id: 'convention',
    name: 'Comic Weekend',
    eventType: 'convention',
    game: null,
    endDate: '2030-01-04',
    stage: 'underway',
    path: '/comic-weekend',
};
const tournament: Listing = {
    ...lan,
    id: 'tournament',
    name: 'Friday Cup',
    eventType: 'tournament',
    game: 'Call of Duty',
    endDate: null,
    timezone: 'America/New_York',
    stage: 'complete',
    path: '/friday-cup',
};
const league: Listing = {
    ...lan,
    id: 'league',
    name: 'Autumn League',
    eventType: 'league',
    game: 'CS2',
    startsAt: null,
    endDate: null,
    timezone: null,
    path: '/autumn-league',
};

type Answer = () => Promise<{ data: ListingsPage }>;
const listings = (events: Listing[], nextCursor: string | null = null): Answer => {
    return () => Promise.resolve({ data: { events, nextCursor } });
};
const fails: Answer = () => Promise.reject({ response: { status: 503 } });

// Opens the Hosting tab. Each request for listed events gets the next answer.
const openHosting = async ({
    profiles = [host],
    hosted = [],
    answers,
}: {
    profiles?: OwnProfile[];
    hosted?: ReturnType<typeof bracketSummary>[];
    answers: Answer[];
}) => {
    const me: Me = { verified: false, default_profile: profiles[0], profiles };
    const waiting = [...answers];
    get.mockImplementation((path: string) => {
        if (path === '/users/me') return Promise.resolve({ data: me });
        if (path === '/brackets/hosting') return Promise.resolve({ data: page(hosted) });
        if (path === '/events/listed') return (waiting.shift() ?? fails)();
        return Promise.reject({ response: { status: 404 } });
    });
    render(
        <MemoryRouter initialEntries={['/dashboard?tab=hosting']}>
            <CurrentUserProvider>
                <Routes>
                    <Route path="/dashboard" element={<EventDashboard />} />
                </Routes>
            </CurrentUserProvider>
        </MemoryRouter>,
    );
    await settle();
    await settle();
};

const section = () => screen.findByRole('region', { name: 'Listed events' });
const cardOf = async (name: string) => {
    const cards = within(await section()).getAllByRole('listitem');
    const card = cards.find((item) => within(item).queryByRole('heading', { name }));
    if (!card) throw new Error(`No card for ${name}`);
    return within(card);
};
const namesShown = async () =>
    within(await section())
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent);
const listedRequests = () => get.mock.calls.filter(([path]) => path === '/events/listed');

beforeEach(() => {
    get.mockReset();
    getSession.mockResolvedValue({ data: { session: { access_token: 'token', user: { id: 'account' } } } });
});

test('lists the events in the order the API gives, each with its type, game and stage', async () => {
    await openHosting({ answers: [listings([lan, convention, league, tournament])] });

    expect(await namesShown()).toEqual(['Island LAN', 'Comic Weekend', 'Autumn League', 'Friday Cup']);
    expect((await cardOf('Island LAN')).getByText('Halo · LAN')).toBeInTheDocument();
    expect((await cardOf('Island LAN')).getByText('Upcoming')).toBeInTheDocument();
    expect((await cardOf('Comic Weekend')).getByText('Convention')).toBeInTheDocument();
    expect((await cardOf('Comic Weekend')).getByText('Underway')).toBeInTheDocument();
    expect((await cardOf('Friday Cup')).getByText('Complete')).toBeInTheDocument();
});

test('shows LAN and convention dates as they are at the venue', async () => {
    await openHosting({ answers: [listings([lan, convention])] });

    expect((await cardOf('Island LAN')).getByText('Jan 4 – 6, 2030')).toBeInTheDocument();
    expect((await cardOf('Comic Weekend')).getByText('Jan 4, 2030')).toBeInTheDocument();
});

test('says when a league has no dates', async () => {
    await openHosting({ answers: [listings([league])] });

    expect((await cardOf('Autumn League')).getByText('No dates set')).toBeInTheDocument();
});

test("shows a tournament's start time", async () => {
    // Midday in UTC, so it's the same day in the timezone of whoever runs this.
    await openHosting({ answers: [listings([{ ...tournament, startsAt: '2030-01-05T12:30:00Z' }])] });

    expect((await cardOf('Friday Cup')).getByText(/^Sat, Jan 5, \d+:\d\d [AP]M$/)).toBeInTheDocument();
});

test("links each event to its page, except a tournament, which hasn't got one yet", async () => {
    await openHosting({ answers: [listings([lan, convention, league, tournament])] });

    const linkOf = async (name: string) => (await cardOf(name)).getByRole('link', { name: `${name} event page` });
    expect(await linkOf('Island LAN')).toHaveAttribute('href', '/lans/island-lan');
    expect(await linkOf('Comic Weekend')).toHaveAttribute('href', '/lans/comic-weekend');
    expect(await linkOf('Autumn League')).toHaveAttribute('href', '/games/CS2/leagues/autumn-league');
    expect((await cardOf('Friday Cup')).queryByRole('link')).toBeNull();
});

test('a host with bracket hosting off sees the events they list and the ones they host', async () => {
    await openHosting({
        profiles: [hostingOff],
        hosted: [bracketSummary({ name: 'Hosted Cup', isEventOwner: true })],
        answers: [listings([lan])],
    });

    expect(await screen.findByRole('heading', { name: 'Hosted Cup' })).toBeInTheDocument();
    expect(await namesShown()).toEqual(['Island LAN']);
});

test("doesn't tell a host with only listed events that they have no events", async () => {
    await openHosting({ answers: [listings([lan])] });

    expect(await screen.findByRole('heading', { name: 'No hosted events yet' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'No events yet' })).toBeNull();
});

test('leaves the section out for a host with no listed events', async () => {
    await openHosting({ answers: [listings([])] });

    expect(await screen.findByRole('heading', { name: 'No events yet' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Listed events' })).toBeNull();
});

test('asks for no listed events without a host profile', async () => {
    await openHosting({ profiles: [player], answers: [] });

    expect(await screen.findByRole('link', { name: 'Add a host profile' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Listed events' })).toBeNull();
    expect(listedRequests()).toEqual([]);
});

test('loads more from where the last page ended, showing an event that moved between them once', async () => {
    await openHosting({ answers: [listings([lan, convention], 'after-convention'), listings([convention, league])] });

    fireEvent.click(within(await section()).getByRole('button', { name: 'Load more' }));
    await settle();

    expect(await namesShown()).toEqual(['Island LAN', 'Comic Weekend', 'Autumn League']);
    expect(listedRequests()[1][1]).toEqual({ params: { cursor: 'after-convention' } });
    expect(within(await section()).queryByRole('button', { name: 'Load more' })).toBeNull();
});

test('keeps the events already shown when loading more fails, and can try again', async () => {
    await openHosting({ answers: [listings([lan], 'after-lan'), fails, listings([league])] });

    fireEvent.click(within(await section()).getByRole('button', { name: 'Load more' }));
    await settle();

    expect(await namesShown()).toEqual(['Island LAN']);
    expect(within(await section()).getByRole('alert')).toHaveTextContent(
        "We couldn't load more of your listed events.",
    );

    fireEvent.click(within(await section()).getByRole('button', { name: 'Load more' }));
    await settle();

    expect(await namesShown()).toEqual(['Island LAN', 'Autumn League']);
    expect(within(await section()).queryByRole('alert')).toBeNull();
    expect(listedRequests()[2][1]).toEqual({ params: { cursor: 'after-lan' } });
});

test("says when the listed events couldn't be loaded, and can try again", async () => {
    await openHosting({ answers: [fails, listings([lan])] });

    expect(within(await section()).getByRole('alert')).toHaveTextContent("We couldn't load your listed events.");

    fireEvent.click(within(await section()).getByRole('button', { name: 'Try again' }));
    await settle();

    expect(await namesShown()).toEqual(['Island LAN']);
    expect(within(await section()).queryByRole('alert')).toBeNull();
});
