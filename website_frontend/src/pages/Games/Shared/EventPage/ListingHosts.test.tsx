import { screen, within } from '@testing-library/react';
import apiClient from 'services/apiClient';
import { apiGetFrom } from 'test/bracketFixtures';
import { lanPage, leaguePage } from 'test/listingPages';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import type { ApiSchema } from 'types/api';
import { Site } from '../../../../Site';

// Who a listing's page says hosts it, and who it lets claim it. Tournaments are in EventPages.test.tsx.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const get = jest.mocked(apiClient.get);

beforeEach(() => {
    get.mockReset();
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

type PageHost = Pick<ApiSchema<'LanInformationOut'>, 'host' | 'has_owner'>;

const unclaimed: PageHost = { host: null, has_owner: false };
const hosted: PageHost = {
    host: { type: 'host', username: 'Ace & Co', public_id: 'hostpub', profile_picture: null },
    has_owner: true,
};

const platform: ApiSchema<'PlatformInformationOut'> = {
    ...unclaimed,
    event_id: '44444444-4444-4444-8444-444444444444',
    name: 'Cash Matches',
    fee_details: [],
    details: [],
    restrictions: {},
    availability: [],
    url: 'https://example.gg/cash-matches',
    header_img: 'header.webp',
    banner_img: 'banner.webp',
    verified: false,
    path: '/cash-matches',
    seo_title: null,
    seo_description: null,
    game: 'Halo',
};
const leagueParent: ApiSchema<'LeagueParentInformationOut'> = {
    ...unclaimed,
    event_id: '55555555-5555-4555-8555-555555555555',
    name: 'Scholars League',
    banner_img: 'banner.webp',
    header_img: 'header.webp',
    verified: false,
    path: '/scholars',
    game: 'Halo',
    leagues: [leaguePage({ name: 'Gold', path: '/scholars/gold' })],
    is_hs: true,
    is_college: false,
    seo_title: null,
    seo_description: null,
};

type Listing = { address: string; request: string; page: PageHost & { name: string } };

const open = async ({ address, request }: Listing, page: unknown) => {
    get.mockImplementation(apiGetFrom({ [request]: page }));
    renderPages(<Site />, [address]);
    await settleAll();
};
const main = () => within(screen.getByRole('main'));
const claimLink = () => main().queryByRole('link', { name: 'here' });

const LAN = { address: '/lans/big-lan', request: '/events/lans/big-lan/information' };
const LEAGUE = { address: '/games/halo/leagues/pro-league', request: '/events/leagues/Halo/pro-league/information' };

describe.each<[string, Listing]>([
    ['LAN', { ...LAN, page: lanPage() }],
    ['convention', { ...LAN, page: lanPage({ game: 'Conventions', team_size: null }) }],
    ['league', { ...LEAGUE, page: leaguePage() }],
    [
        'League Parent',
        {
            address: '/games/halo/leagues/scholars',
            request: '/events/leagues/Halo/scholars/information',
            page: leagueParent,
        },
    ],
    [
        'wager',
        { address: '/games/halo/wagers/cash-matches', request: '/events/wagers/Halo/cash-matches', page: platform },
    ],
    [
        'head-to-head',
        {
            address: '/games/halo/head-to-head/cash-matches',
            request: '/events/head-to-head/Halo/cash-matches',
            page: platform,
        },
    ],
])('The page of a %s', (_type, listing) => {
    it("links to its host's profile, and can't be claimed once it has an owner", async () => {
        await open(listing, { ...listing.page, ...hosted });

        expect(main().getByText(/Hosted by/)).toHaveTextContent(/^Hosted by Ace & Co$/);
        expect(main().getByRole('link', { name: 'Ace & Co' })).toHaveAttribute(
            'href',
            '/profile/hostpub/Ace%20%26%20Co',
        );
        expect(claimLink()).toBeNull();
    });

    it("has no host line for an owner with no host profile, and still can't be claimed", async () => {
        await open(listing, { ...listing.page, host: null, has_owner: true });

        expect(main().getByRole('heading', { name: listing.page.name })).toBeInTheDocument();
        expect(main().queryByText(/Hosted by/)).toBeNull();
        expect(claimLink()).toBeNull();
    });

    it('can be claimed while nobody owns it', async () => {
        await open(listing, listing.page);

        expect(main().queryByText(/Hosted by/)).toBeNull();
        expect(claimLink()).toBeInTheDocument();
    });

    it('works with an older response that has neither', async () => {
        const { host, has_owner, ...olderPage } = listing.page;
        await open(listing, olderPage);

        expect(main().queryByText(/Hosted by/)).toBeNull();
        expect(claimLink()).toBeInTheDocument();
    });
});

it("opens a League Parent's own claim page", async () => {
    await open(
        {
            address: '/games/halo/leagues/scholars',
            request: '/events/leagues/Halo/scholars/information',
            page: leagueParent,
        },
        leagueParent,
    );

    // Not "this event", as it isn't one.
    expect(main().getByText(/Do you run this/)).toHaveTextContent('Do you run this? Claim here');
    expect(main().getByRole('link', { name: 'here' })).toHaveAttribute(
        'href',
        '/claim-event/55555555-5555-4555-8555-555555555555',
    );
});

it.each<[string, Listing]>([
    ['cancelled LAN', { ...LAN, page: lanPage({ stage: 'cancelled' }) }],
    ['cancelled league', { ...LEAGUE, page: leaguePage({ stage: 'cancelled' }) }],
    ['hosted LAN', { ...LAN, page: lanPage({ hosting: 'hosted', bracket_public_id: 'evt-1', stage: 'registration' }) }],
])("can't claim a %s, even with no owner", async (_type, listing) => {
    await open(listing, listing.page);

    expect(main().getByRole('heading', { name: listing.page.name })).toBeInTheDocument();
    expect(claimLink()).toBeNull();
});
