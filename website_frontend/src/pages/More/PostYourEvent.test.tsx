import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { HostRequiredNotice } from 'components/HostRequiredNotice/HostRequiredNotice';
import { MoreNavItem } from 'components/Navbar/DropdownNavItems';
import { RequireBracketHost } from 'components/RequireBracketHost/RequireBracketHost';
import { CurrentUserProvider } from 'hooks';
import { dismissHostNotice } from 'hooks/usePostYourEvent';
import { CreateEvent } from 'pages/Host/CreateEvent';
import { ProfileSettings } from 'pages/Accounts/Settings/ProfileSettings';
import { supabase } from 'services/supabaseClient';
import apiClient from 'services/apiClient';
import { settle } from 'test/settle';
import type { ApiResponse, ApiSchema } from 'types/api';
import { PostYourEventEntry } from './PostYourEventEntry';

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), patch: jest.fn() } }));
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

const get = apiClient.get as jest.Mock;
const patch = apiClient.patch as jest.Mock;
const getSession = supabase.auth.getSession as jest.Mock;

const host: OwnProfile = {
    type: 'host',
    username: 'HostCo',
    public_id: 'hostpub',
    profile_picture: null,
    bracket_hosting: true,
};
const player: OwnProfile = { ...host, type: 'player', username: 'Plays', public_id: 'playpub' };
const viewingAs = (profile: OwnProfile, ...others: OwnProfile[]): Me => ({
    verified: false,
    default_profile: profile,
    profiles: [profile, ...others],
});

const signedIn = () =>
    getSession.mockResolvedValue({ data: { session: { access_token: 'token', user: { id: 'account' } } } });
const signedOut = () => getSession.mockResolvedValue({ data: { session: null } });

const accountAnswers = (answer: () => Promise<Me>) =>
    get.mockImplementation((path: string) =>
        path === '/users/me' ? answer().then((data) => ({ data })) : Promise.reject({ response: { status: 404 } }),
    );
const accountIs = (me: Me) => accountAnswers(() => Promise.resolve(me));
const accountFailsWith = (status: number) => accountAnswers(() => Promise.reject({ response: { status } }));

const CurrentUrl = () => <output aria-label="Current URL">{useLocation().pathname}</output>;

const openSite = async (path: string) => {
    render(
        <MemoryRouter initialEntries={[path]}>
            <CurrentUserProvider>
                <MoreNavItem closeMenu={() => {}} isOpen onToggle={() => {}} />
                <HostRequiredNotice />
                <CurrentUrl />
                <Routes>
                    <Route path="/" element={<p>Home page</p>} />
                    <Route path="/games" element={<p>Games page</p>} />
                    <Route path="/profile/*" element={<p>Profile page</p>} />
                    <Route path="/settings/profile/:type" element={<ProfileSettings />} />
                    <Route path="/more/eventhost" element={<PostYourEventEntry />} />
                    <Route path="/host/events" element={<RequireBracketHost />}>
                        <Route path="new" element={<CreateEvent />} />
                    </Route>
                </Routes>
            </CurrentUserProvider>
        </MemoryRouter>,
    );
    await settle();
};

const currentUrl = () => screen.getByRole('status', { name: 'Current URL' }).textContent;
const eventForm = () => screen.findByRole('heading', { level: 1, name: /event/i });

const fromTheNavbar = async () => {
    await openSite('/games');
    fireEvent.click(screen.getByRole('link', { name: 'Post Your Event' }));
    await settle();
};
const fromTheOldAddress = () => openSite('/more/eventhost');

beforeEach(() => {
    get.mockReset();
    patch.mockReset();
    signedIn();
});
afterEach(() => act(() => dismissHostNotice()));

describe.each([
    ['the navbar', fromTheNavbar, '/games'],
    ['the old address', fromTheOldAddress, '/'],
])('"Post Your Event" from %s', (_from, postYourEvent, staysOn) => {
    test('opens the event form for a host', async () => {
        accountIs(viewingAs(host));
        await postYourEvent();

        expect(await eventForm()).toBeInTheDocument();
        expect(currentUrl()).toBe('/host/events/new');
    });

    test('waits while the account is loading, then opens the event form', async () => {
        let answer: (me: Me) => void = () => {};
        accountAnswers(() => new Promise((resolve) => (answer = resolve)));
        await postYourEvent();

        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.getByText('Loading...')).toBeInTheDocument();

        await act(async () => answer(viewingAs(host)));

        expect(await eventForm()).toBeInTheDocument();
    });

    test("says the account couldn't be loaded, not to log in", async () => {
        accountFailsWith(500);
        await postYourEvent();

        expect(screen.getByRole('alert')).toHaveTextContent(
            "We couldn't load your account. Refresh the page and try again.",
        );
        expect(screen.queryByRole('link', { name: 'Log in' })).toBeNull();
        expect(currentUrl()).toBe(staysOn);
    });

    test('asks someone who never finished signing up to finish', async () => {
        accountFailsWith(404);
        await postYourEvent();

        expect(screen.getByRole('alert')).toHaveTextContent('Finish signing up before you post an event.');
        expect(screen.getByRole('link', { name: 'Finish signing up' })).toHaveAttribute('href', '/complete-profile');
        expect(currentUrl()).toBe(staysOn);
    });

    test('asks a signed-out visitor to log in', async () => {
        signedOut();
        await postYourEvent();

        expect(screen.getByRole('alert')).toHaveTextContent('Posting an event needs a host account.');
        expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    });

    test('tells a host with bracket hosting off how to turn it on', async () => {
        accountIs(viewingAs({ ...host, bracket_hosting: false }));
        await postYourEvent();

        expect(screen.getByRole('alert')).toHaveTextContent('Bracket hosting is turned off for your host profile.');
        expect(screen.getByRole('link', { name: 'Open Settings' })).toHaveAttribute('href', '/settings/profile/host');
        expect(currentUrl()).toBe(staysOn);
    });

    test('switches to the host profile first', async () => {
        accountIs(viewingAs(player, host));
        patch.mockResolvedValue({ data: viewingAs(host, player) });
        await postYourEvent();

        expect(patch).toHaveBeenCalledWith('/users/me/default-profile', { type: 'host' }, expect.anything());
        expect(await eventForm()).toBeInTheDocument();
    });

    test("says why it couldn't switch to the host profile", async () => {
        accountIs(viewingAs(player, host));
        patch.mockRejectedValue({ response: { status: 503 } });
        await postYourEvent();

        expect(screen.getByRole('alert')).toHaveTextContent(
            "We couldn't switch to your host profile. Something went wrong on our end. Please try again in a moment.",
        );
        expect(currentUrl()).toBe(staysOn);
    });
});

test('the old address shows that it is working while it switches profile', async () => {
    accountIs(viewingAs(player, host));
    patch.mockReturnValue(new Promise(() => {}));
    await fromTheOldAddress();

    expect(screen.getByText('Loading...')).toBeInTheDocument();
});

test("the event form's own address tells a host with bracket hosting off how to turn it on", async () => {
    accountIs(viewingAs({ ...host, bracket_hosting: false }));
    await openSite('/host/events/new');

    expect(screen.getByRole('alert')).toHaveTextContent('Bracket hosting is turned off for your host profile.');
    expect(screen.queryByRole('heading', { level: 1, name: /event/i })).toBeNull();
});

test('a host who turns bracket hosting on in Settings can post straight away', async () => {
    let bracketHosting = false;
    const settings = (): ApiSchema<'ProfileSettingsOut'> => ({
        public_id: host.public_id,
        type: 'host',
        username: host.username,
        verified: false,
        is_default: true,
        bio: null,
        profile_picture: null,
        bracket_hosting: bracketHosting,
        other_roles: [],
        other_role_detail: null,
        links: {},
        details: { organization: 'HostCo', hosted_games: [], host_country: 'US', event_types: [] },
    });
    get.mockImplementation((path: string) => {
        if (path === '/users/me') {
            return Promise.resolve({ data: viewingAs({ ...host, bracket_hosting: bracketHosting }) });
        }
        if (path === '/users/me/profiles/host') return Promise.resolve({ data: settings() });
        return Promise.reject({ response: { status: 404 } });
    });
    patch.mockImplementation((_path: string, changes: ApiSchema<'ProfileUpdate'>) => {
        bracketHosting = changes.bracket_hosting === true;
        return Promise.resolve({ data: settings() });
    });
    await openSite('/settings/profile/host');
    fireEvent.click(await screen.findByRole('button', { name: /Bracket hosting/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Yes/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Save & Continue' }));
    await settle();
    fireEvent.click(screen.getByRole('link', { name: 'Post Your Event' }));

    expect(await eventForm()).toBeInTheDocument();
});
