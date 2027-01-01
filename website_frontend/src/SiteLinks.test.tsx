import { fireEvent, screen, within } from '@testing-library/react';
import apiClient from 'services/apiClient';
import { clearWallet } from 'services/wallet';
import { apiGetFrom, bracketSummary, page } from 'test/bracketFixtures';
import { profileEvent, profileEvents } from 'test/profileEvents';
import { renderPages } from 'test/renderPages';
import { pageSeo } from 'test/pageSeo';
import { settleAll } from 'test/settle';
import type { ApiSchema } from 'types/api';
import { Site } from './Site';

// The links outside the hosting pages (HostLinks.test covers those), opened through the site's own routes.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));
// Jest can't draw a map.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));

const get = jest.mocked(apiClient.get);
const scrollIntoView = jest.fn();

beforeEach(() => {
    get.mockReset();
    clearWallet();
    scrollIntoView.mockReset();
    // jsdom can't scroll.
    Element.prototype.scrollIntoView = scrollIntoView;
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => {
    jest.restoreAllMocks();
    window.history.replaceState(null, '', '/');
});

const player: ApiSchema<'OwnProfileSummary'> = {
    type: 'player',
    username: 'Ace & Co',
    public_id: 'playpub',
    bracket_hosting: true,
};
const host: ApiSchema<'OwnProfileSummary'> = { ...player, type: 'host', username: 'HostCo', public_id: 'hostpub' };
const publicProfile = (profile: ApiSchema<'OwnProfileSummary'>, others: ApiSchema<'OwnProfileSummary'>[]) => ({
    ...profile,
    profile_picture: null,
    verified: false,
    bio: null,
    links: {},
    details: {},
    other_roles: [],
    others,
});
const wallet: ApiSchema<'WalletOut'> = {
    depositedCents: 2500,
    earningsCents: 0,
    totalCents: 2500,
    pendingWithdrawalCents: 0,
    frozen: false,
    frozenAt: null,
    autoPayUntil: null,
};
const team: ApiSchema<'TeamOut'> = {
    public_id: 'team/1',
    name: 'Reds',
    games: [],
    picture: null,
    created_at: '2030-01-01T00:00:00Z',
    owner: player,
    my_role: 'owner',
    members: [{ public_id: 'mate', username: 'Mate', profile_picture: null, role: 'player' }],
    invites: [
        {
            id: 'inv-1',
            public_id: 'asked',
            username: 'Asked',
            profile_picture: null,
            created_at: '2030-01-01T00:00:00Z',
        },
    ],
};
const lan: ApiSchema<'LansOut'> = {
    event_id: '11111111-1111-4111-8111-111111111111',
    name: 'Big LAN',
    date: 'March 5',
    location: 'Austin, TX',
    details: [],
    fee_details: [],
    url: 'https://example.gg/big-lan',
    header_img: '',
    banner_img: '',
    header_img_is_default: false,
    verified: true,
    archived: false,
    path: '/series/big-lan',
    lat: 0,
    long: 0,
    pin_is_approximate: false,
    game: 'Call of Duty',
    seo_title: 'Big LAN',
    seo_description: 'Big LAN',
    usync_pass: true,
    stage: 'upcoming',
};
const lanInformation: ApiSchema<'LanInformationOut'> = {
    ...lan,
    hosting: 'listed',
    bracket_public_id: null,
    host: null,
    has_owner: false,
    team_size: '4v4',
    staff_fee_details: [],
    entry_fee_cents: 0,
    entry_fee_text: null,
    prize_cents: null,
    prize_basis: null,
    prize_text: null,
    passes_on_sale: true,
};

const open = async (address: string, responses: Record<string, unknown> = {}) => {
    get.mockImplementation(
        apiGetFrom({
            '/users/me': { verified: false, default_profile: player, profiles: [player, host] },
            '/users/profiles/playpub': publicProfile(player, [host]),
            '/users/profiles/hostpub': publicProfile(host, [player]),
            '/notifications': [],
            '/chats': [],
            '/teams/me': [],
            '/teams/invites/me': [],
            '/brackets/admin-invites': [],
            '/brackets/entered': page([]),
            '/brackets/hosting': page([]),
            '/wallet': wallet,
            '/wallet/history': { items: [], nextBefore: null },
            ...responses,
        }),
    );
    // WalletCard reads the real address bar.
    window.history.replaceState(null, '', address);
    const view = renderPages(<Site />, [address]);
    await settleAll();
    await settleAll();
    return view;
};
const main = () => within(screen.getByRole('main'));
const addressesOf = (links: HTMLElement[]) => links.map((link) => link.getAttribute('href'));
const expectLink = (name: string | RegExp, href: string) =>
    expect(main().getByRole('link', { name })).toHaveAttribute('href', href);

describe('The navbar', () => {
    it('links the bell to teams, events and what the invites are for', async () => {
        await open('/more/FAQ', {
            '/brackets/admin-invites': [
                { id: 'a1', eventId: 'evt/1', eventName: 'Friday Cup', game: 'Halo', startsAt: null, host },
            ],
            '/teams/invites/me': [{ id: 't1', team, invited_by: host, created_at: '2030-01-01T00:00:00Z' }],
        });
        fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
        await settleAll();
        expect(screen.getByRole('link', { name: 'Friday Cup' })).toHaveAttribute('href', '/brackets/evt%2F1');
        expect(screen.getByRole('link', { name: 'Reds' })).toHaveAttribute('href', '/teams/team%2F1');
        expect(screen.getByRole('link', { name: 'HostCo' })).toHaveAttribute('href', '/profile/hostpub/HostCo');
        expect(screen.getByRole('link', { name: 'Your teams' })).toHaveAttribute('href', '/dashboard?tab=teams');
        expect(screen.getByRole('link', { name: 'Your events' })).toHaveAttribute('href', '/dashboard');
    });

    it('links the account menu to the profile', async () => {
        await open('/more/FAQ');
        fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
        await settleAll();
        // The dropdown's, and the mobile menu's.
        expect(addressesOf(screen.getAllByRole('menuitem', { name: 'Profile' }))).toEqual([
            '/profile/playpub/Ace%20%26%20Co',
            '/profile/playpub/Ace%20%26%20Co',
        ]);
    });

    it.each([
        ['on another page', '/more/FAQ'],
        ['already on their own profile', '/profile/playpub/Ace%20%26%20Co'],
    ])('takes a player to their wallet: %s', async (_from, address) => {
        const view = await open(address);
        expect(scrollIntoView).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
        await settleAll();
        // The page reads the real address bar, which this test's router doesn't move.
        window.history.replaceState(null, '', '#wallet');
        fireEvent.click(screen.getAllByRole('menuitem', { name: /^Wallet:/ })[0]);
        await settleAll();
        expect(`${view.address()}${view.hash()}`).toBe('/profile/playpub/Ace%20%26%20Co#wallet');
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });
});

describe('The match chat', () => {
    const chat: ApiSchema<'ChatOut'> = {
        id: 'c1',
        kind: 'match',
        role: 'admin',
        title: 'Alpha vs Bravo',
        subtitle: 'Friday Cup',
        eventPublicId: 'evt/1',
        matchCode: 'W1 M2',
        hasUnread: false,
        lastMessageAt: null,
        closesAt: null,
        openedAt: '2030-01-01T00:00:00Z',
    };
    const openChat = async (over: Partial<ApiSchema<'ChatOut'>> = {}) => {
        await open('/more/FAQ', { '/chats': [{ ...chat, ...over }], '/chats/c1/messages': [] });
        fireEvent.click(screen.getByRole('button', { name: 'Match chats' }));
        fireEvent.click(screen.getByRole('button', { name: /Alpha vs Bravo/ }));
        await settleAll();
        return screen.getByRole('region', { name: 'Chat: Alpha vs Bravo' });
    };

    it('links to the match', async () => {
        const chatWindow = await openChat();
        expect(within(chatWindow).getByRole('link', { name: 'Decide on match page' })).toHaveAttribute(
            'href',
            '/brackets/evt%2F1/matches/W1%20M2',
        );
    });

    it('stays open without a link when the API no longer has its match', async () => {
        const chatWindow = await openChat({ eventPublicId: null, matchCode: null });
        expect(within(chatWindow).queryByRole('link')).toBeNull();
        expect(within(chatWindow).getByRole('textbox')).toBeInTheDocument();
    });
});

const walletLine: ApiSchema<'WalletLineOut'> = {
    id: 1,
    kind: 'entry_fee',
    bucket: 'deposited',
    amountCents: -500,
    createdAt: '2030-01-01T00:00:00Z',
    reason: null,
    eventId: 'evt/1',
    eventName: 'Friday Cup',
};

describe('A profile', () => {
    it("links a player's own events, teams and wallet history", async () => {
        await open('/profile/playpub/Ace%20%26%20Co', {
            '/brackets/entered': page([bracketSummary({ id: 'evt-1' })]),
            '/teams/me': [team],
            '/wallet/history': { items: [walletLine], nextBefore: null },
        });
        expectLink('Event Dashboard', '/dashboard?tab=entered');
        expectLink('View event', '/brackets/evt-1');
        expectLink('Manage teams', '/dashboard?tab=teams');
        expectLink(/Reds/, '/teams/team%2F1');
        expectLink('Friday Cup', '/brackets/evt%2F1');
    });

    it('names the event of a wallet line without linking to it when the API sends no id', async () => {
        await open('/profile/playpub/Ace%20%26%20Co', {
            '/wallet/history': { items: [{ ...walletLine, eventId: null }], nextBefore: null },
        });
        expect(main().getByText(/Friday Cup/)).toBeInTheDocument();
        expect(main().queryByRole('link', { name: 'Friday Cup' })).toBeNull();
    });

    it("links a host's own events", async () => {
        await open('/profile/hostpub/HostCo', { '/brackets/hosting': page([bracketSummary({ id: 'evt-1' })]) });
        expectLink('Event Dashboard', '/dashboard?tab=hosting');
        expectLink('Manage', '/host/events/evt-1');
        expectLink('+ Add event', '/host/events/new');
    });

    it("links the events another host runs, listed ones by their game's section", async () => {
        await open('/profile/otherpub/Other', {
            '/users/profiles/otherpub': publicProfile({ ...host, public_id: 'otherpub', username: 'Other' }, []),
            '/events/by-host/otherpub': profileEvents([
                profileEvent({ id: 'hosted', bracketPublicId: 'evt-1' }),
                profileEvent({ eventType: 'league', game: 'Halo', path: '/pro-league' }),
            ]),
        });
        expect(addressesOf(main().getAllByRole('link', { name: 'View event' }))).toEqual([
            '/brackets/evt-1',
            '/games/halo/leagues/pro-league',
        ]);
    });

    // A convention is a LAN too, and has no game.
    it.each([
        ['Call of Duty', profileEvent({ game: 'Call of Duty', path: '/series/big-lan' })],
        ['Conventions', profileEvent({ eventType: 'convention', game: null, path: '/series/big-lan' })],
    ])("opens a host's listed LAN: %s", async (game, event) => {
        const view = await open('/profile/otherpub/Other', {
            '/users/profiles/otherpub': publicProfile({ ...host, public_id: 'otherpub', username: 'Other' }, []),
            '/events/by-host/otherpub': profileEvents([event]),
            '/events/lans/series%2Fbig-lan/information': { ...lanInformation, game },
        });
        fireEvent.click(main().getByRole('link', { name: 'View event' }));
        await settleAll();
        expectLink('Get passes', '/passes/series/big-lan');
        expect(view.address()).toBe('/lans/series/big-lan');
    });

    it('goes to the current name, and to the other profiles of the account', async () => {
        const view = await open('/profile/playpub/Old');
        expect(view.address()).toBe('/profile/playpub/Ace%20%26%20Co');
        fireEvent.click(main().getByRole('tab', { name: 'Host' }));
        await settleAll();
        expect(view.address()).toBe('/profile/hostpub/HostCo');
    });
});

describe('A team', () => {
    it('links to its people and back to the teams', async () => {
        await open('/teams/team%2F1', { '/teams/team%2F1': team });
        expectLink('← Teams', '/dashboard?tab=teams');
        expectLink('Ace & Co', '/profile/playpub/Ace%20%26%20Co');
        expectLink(/Mate/, '/profile/mate/Mate');
        expectLink(/Asked/, '/profile/asked/Asked');
    });
});

describe('Settings', () => {
    it("links to each profile's settings, and to the ones to add", async () => {
        await open('/settings/profile');
        expectLink(/HostCo/, '/settings/profile/host');
        expect(addressesOf(main().getAllByRole('link'))).toEqual(
            expect.arrayContaining(['/settings/profile/player', '/settings/profile/add/org']),
        );
    });
});

describe('A LAN', () => {
    it('links to its passes and to claiming it', async () => {
        await open('/lans/series/big-lan', { '/events/lans/series%2Fbig-lan/information': lanInformation });
        expectLink('Get passes', '/passes/series/big-lan');
        expectLink('here', '/claim-event/11111111-1111-4111-8111-111111111111');
        expect(pageSeo().canonicalUrl).toBe('https://www.usync.gg/lans/series/big-lan');
    });

    it.each([
        ['every LAN', '/lans/all', { '/events/all_lans': [lan] }],
        ["a game's LANs", '/games/call-of-duty/lans', { '/events/lans/Call%20of%20Duty': [lan] }],
        ['the conventions', '/other-lans', { '/events/lans/Conventions': [lan] }],
    ])('is linked to from %s', async (_page, address, responses) => {
        const view = await open(address, responses);
        expect(addressesOf(main().getAllByRole('link', { name: 'Big LAN' }))).toContain('/lans/series/big-lan');
        fireEvent.click(main().getByRole('button', { name: 'More Info' }));
        await settleAll();
        expect(view.address()).toBe('/lans/series/big-lan');
    });
});

describe('Articles', () => {
    it('are linked to from their list, the FAQ and each other', async () => {
        const { unmount } = await open('/more/articles');
        expectLink(/How We Fix It/, '/more/articles/How-We-Fix-It');
        unmount();

        const faq = await open('/more/FAQ');
        expect(addressesOf(main().getAllByRole('link'))).toEqual(
            expect.arrayContaining([
                '/more/articles/The-Problem-With-Esports',
                '/more/articles/What-We-Provide',
                '/more/articles/How-We-Fix-It',
            ]),
        );
        faq.unmount();

        await open('/more/articles/The-Problem-With-Esports');
        expectLink(/What uSync Provides/, '/more/articles/What-We-Provide');
        expect(pageSeo().canonicalUrl).toBe('https://www.usync.gg/more/articles/The-Problem-With-Esports');
    });
});
