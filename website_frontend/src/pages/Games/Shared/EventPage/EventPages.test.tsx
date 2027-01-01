import { fireEvent, screen, within } from '@testing-library/react';
import apiClient from 'services/apiClient';
import { apiGetFrom } from 'test/bracketFixtures';
import { inBrowserTimezone } from 'test/browserTimezone';
import { pageSeo } from 'test/pageSeo';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import { tournamentPage } from 'test/tournamentPage';
import type { TournamentPage } from 'test/tournamentPage';
import type { ApiSchema } from 'types/api';
import { Site } from '../../../../Site';

// What a LAN's, tournament's or league's Event Page says at each stage: its main button, cost, dates and name.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));
// The tournaments page loads scraped tournaments without the API client.
jest.mock('axios', () => ({ __esModule: true, default: { get: () => Promise.resolve({ data: [] }) } }));

const get = jest.mocked(apiClient.get);

beforeEach(() => {
    get.mockReset();
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

type LanPage = ApiSchema<'LanInformationOut'>;
type League = ApiSchema<'LeaguesOut'>;

const listedLan: LanPage = {
    event_id: '11111111-1111-4111-8111-111111111111',
    hosting: 'listed',
    bracket_public_id: null,
    name: 'Big LAN',
    date: 'March 5 - 7, 2030',
    location: 'Austin, TX',
    details: ['Bring a pad.'],
    fee_details: ['$25.00 per player'],
    staff_fee_details: [],
    entry_fee_cents: 2500,
    entry_fee_text: null,
    prize_cents: null,
    prize_basis: null,
    prize_text: null,
    team_size: '4v4',
    url: 'https://example.gg/big-lan',
    header_img: 'header.webp',
    banner_img: 'banner.webp',
    header_img_is_default: true,
    verified: false,
    stage: 'upcoming',
    archived: false,
    path: '/big-lan',
    lat: 0,
    long: 0,
    pin_is_approximate: false,
    game: 'Halo',
    seo_title: 'Big LAN',
    seo_description: 'Big LAN',
    usync_pass: false,
    passes_on_sale: false,
};
const hostedLan: LanPage = {
    ...listedLan,
    hosting: 'hosted',
    bracket_public_id: 'evt-1',
    url: 'https://www.usync.gg/brackets/evt-1',
    stage: 'registration',
};
const league: League = {
    event_id: '22222222-2222-4222-8222-222222222222',
    name: 'Pro League',
    seasonality: 'Annual Spring and Fall Seasons',
    seasons: ['spring', 'fall'],
    season_text: null,
    start_date: null,
    end_date: null,
    timezone: null,
    details: ['Weekly matches'],
    region: 'NA',
    team_size: '4v4',
    fee_details: ['$40 per team'],
    url: 'https://example.gg/pro-league',
    header_img: 'header.webp',
    banner_img: 'banner.webp',
    header_img_is_default: true,
    verified: false,
    stage: 'upcoming',
    path: '/pro-league',
    group: null,
    game: 'Halo',
    is_hs: false,
    is_college: false,
    seo_title: 'Pro League',
    seo_description: 'Pro League',
};

const open = async (address: string, responses: Record<string, unknown>) => {
    get.mockImplementation(apiGetFrom(responses));
    const view = renderPages(<Site />, [address]);
    await settleAll();
    return view;
};
const openLan = (lan: LanPage, bracket: ApiSchema<'LanBracketOut'> | null = null) =>
    open('/lans/big-lan', { '/events/lans/big-lan/information': lan, '/events/lans/big-lan/bracket': bracket });
const openLeague = (page: League) =>
    open('/games/halo/leagues/pro-league', { '/events/leagues/Halo/pro-league/information': page });

const main = () => within(screen.getByRole('main'));
const ENTRY_LINKS = /^(Join Now|Visit event site|Get passes|Register|View bracket)$/;
/** Every link that enters or follows the event, as "text -> address". */
const entryLinks = () =>
    main()
        .queryAllByRole('link', { name: ENTRY_LINKS })
        .map((link) => `${link.textContent} -> ${link.getAttribute('href')}`);
const eventName = () => main().queryByRole('heading', { level: 2, name: 'Big LAN' });

const OWN_SITE = 'https://example.gg/big-lan';
const selling = { usync_pass: true };

describe("A LAN's main button", () => {
    it.each<[string, LanPage, string, string[]]>([
        ['upcoming', { ...listedLan, stage: 'upcoming' }, 'Upcoming', [`Join Now -> ${OWN_SITE}`]],
        ['underway', { ...listedLan, stage: 'underway' }, 'Underway', [`Visit event site -> ${OWN_SITE}`]],
        ['completed', { ...listedLan, stage: 'complete' }, 'Complete', [`Visit event site -> ${OWN_SITE}`]],
        [
            'upcoming and selling passes',
            { ...listedLan, ...selling, passes_on_sale: true },
            'Upcoming',
            ['Get passes -> /passes/big-lan'],
        ],
        [
            'upcoming and selling passes before it was marked as a LAN that does',
            { ...listedLan, passes_on_sale: true },
            'Upcoming',
            ['Get passes -> /passes/big-lan'],
        ],
        [
            'underway and selling passes',
            { ...listedLan, ...selling, passes_on_sale: true, stage: 'underway' },
            'Underway',
            ['Get passes -> /passes/big-lan'],
        ],
        [
            'upcoming with no pass on sale',
            { ...listedLan, ...selling },
            'Upcoming',
            [`Visit event site -> ${OWN_SITE}`],
        ],
        [
            'underway with no pass on sale',
            { ...listedLan, ...selling, stage: 'underway' },
            'Underway',
            [`Visit event site -> ${OWN_SITE}`],
        ],
        [
            'completed, having sold passes',
            { ...listedLan, ...selling, stage: 'complete' },
            'Complete',
            [`Visit event site -> ${OWN_SITE}`],
        ],
        ['hosted, taking sign-ups', hostedLan, 'Registration open', ['Register -> /brackets/evt-1']],
        ['hosted, seeding', { ...hostedLan, stage: 'seeding' }, 'Seeding', ['View bracket -> /brackets/evt-1']],
        ['hosted and live', { ...hostedLan, stage: 'live' }, 'Live', ['View bracket -> /brackets/evt-1']],
        ['hosted, completed', { ...hostedLan, stage: 'complete' }, 'Complete', ['View bracket -> /brackets/evt-1']],
        ['hosted, paid out', { ...hostedLan, stage: 'paid_out' }, 'Paid out', ['View bracket -> /brackets/evt-1']],
    ])('fits a LAN that is %s', async (_case, lan, stage, links) => {
        // A hosted LAN's published bracket is already behind its main button.
        await openLan(lan, lan.hosting === 'hosted' ? { public_id: 'evt-1', status: 'published' } : null);

        expect(main().getByText(stage)).toBeInTheDocument();
        expect(entryLinks()).toEqual(links);
    });

    it('says passes are off sale only while the LAN is upcoming', async () => {
        await openLan({ ...listedLan, ...selling });
        expect(main().getByText("Passes aren't on sale right now")).toBeInTheDocument();
    });

    it('says nothing of passes once the LAN is underway', async () => {
        await openLan({ ...listedLan, ...selling, stage: 'underway' });
        expect(main().queryByText(/on sale/)).toBeNull();
    });

    it.each<[string, LanPage, string[]]>([
        ['listed', { ...listedLan, ...selling, stage: 'cancelled' }, []],
        ['hosted', { ...hostedLan, stage: 'cancelled' }, ['View bracket -> /brackets/evt-1']],
    ])('is missing from a cancelled %s LAN, which says so', async (_hosting, lan, links) => {
        await openLan(lan);
        expect(main().getByText('Cancelled')).toBeInTheDocument();
        expect(main().getByText("This event was cancelled, so it won't take place.")).toBeInTheDocument();
        expect(entryLinks()).toEqual(links);
        expect(within(main().getByRole('group', { name: 'Entry Fee' })).queryByRole('link')).toBeNull();
        expect(main().queryByText(/on sale/)).toBeNull();
    });

    it("leaves a listed LAN's staff-built bracket its own link", async () => {
        await openLan({ ...listedLan, stage: 'underway' }, { public_id: 'evt-2', status: 'published' });
        expect(entryLinks()).toEqual([`Visit event site -> ${OWN_SITE}`, 'View bracket -> /brackets/evt-2']);
    });
});

describe('What a LAN costs and pays', () => {
    const PAID_BY_HOST = 'Prize paid by the host, not uSync';

    it.each<[string, Partial<LanPage>, string[]]>([
        ['a team fee', {}, ['$25 per player · $100 per team']],
        ['cents', { entry_fee_cents: 1234, team_size: '2v2' }, ['$12.34 per player · $24.68 per team']],
        ['a solo fee', { team_size: '1v1' }, ['$25 per player']],
        ['no team size', { team_size: null }, ['$25 per player']],
        ["a convention's price", { game: 'Conventions', team_size: null }, ['$25 per person']],
        ['no fee', { entry_fee_cents: 0 }, ['Free entry']],
        [
            'a guaranteed prize',
            { entry_fee_cents: 0, prize_cents: 100_000, prize_basis: 'guaranteed' },
            ['Free entry', '$1,000 prize pool · Guaranteed', PAID_BY_HOST],
        ],
        [
            'a prize based on entrants',
            { entry_fee_cents: 0, prize_cents: 50_000, prize_basis: 'entrant_based' },
            ['Free entry', '$500 prize pool · Based on entrants', PAID_BY_HOST],
        ],
        [
            "staff's bullets instead",
            { staff_fee_details: ['$100 per team', 'Top 3 paid'], prize_cents: 50_000, prize_basis: 'guaranteed' },
            ['$100 per team', 'Top 3 paid'],
        ],
        ['nothing it knows of', { entry_fee_cents: null }, []],
    ])('shows %s', async (_case, cost, lines) => {
        await openLan({ ...listedLan, ...cost });
        expect(feeLines()).toEqual(lines);
    });

    it.each<[string, Partial<LanPage>, string[]]>([
        [
            'a prize that entry fees pay for',
            { entry_fee_cents: 500, prize_basis: 'entrant_based' },
            ['$5 per player · $20 per team', 'Prize pool · Based on entrants'],
        ],
        [
            "the host's own words",
            { entry_fee_cents: null, entry_fee_text: '$10 at the door', prize_text: 'A trophy' },
            ['$10 at the door', 'A trophy'],
        ],
    ])('shows %s for a hosted LAN, without saying the host pays', async (_case, cost, lines) => {
        await openLan({ ...hostedLan, ...cost });
        expect(feeLines()).toEqual(lines);
    });
});

/** The lines of the Entry Fee card, without its title and button. */
const feeLines = () => {
    const card = main().getByRole('group', { name: 'Entry Fee' });
    return within(card)
        .queryAllByRole('listitem')
        .map((line) => line.textContent);
};

describe("An event's name", () => {
    it.each([
        ['a verified event with the default header', { verified: true, header_img_is_default: true }, true],
        ['an unverified event', { verified: false, header_img_is_default: true }, true],
        ['an uploaded header', { verified: true, header_img_is_default: false }, false],
    ])('for %s', async (_case, header, shown) => {
        await openLan({ ...listedLan, ...header });
        expect(eventName() !== null).toBe(shown);
    });

    it('shows on a verified league with the default header', async () => {
        await openLeague({ ...league, verified: true });
        expect(main().getByRole('heading', { level: 2, name: 'Pro League' })).toBeInTheDocument();
    });
});

it("shows a LAN's dates as the API words them, which is as they are at the venue", async () => {
    await openLan(listedLan);
    expect(main().getByText('March 5 - 7, 2030')).toBeInTheDocument();
});

describe('The claim link', () => {
    it("is on a listed LAN's page", async () => {
        await openLan(listedLan);
        expect(main().getByText(/Own this event/)).toBeInTheDocument();
    });

    it("isn't on a hosted LAN's page", async () => {
        await openLan(hostedLan);
        expect(main().queryByText(/Own this event/)).toBeNull();
    });
});

describe('A league', () => {
    it.each<[League['stage'], string, string[]]>([
        ['upcoming', 'Upcoming', ['Join Now -> https://example.gg/pro-league']],
        ['underway', 'Underway', ['Visit event site -> https://example.gg/pro-league']],
        ['complete', 'Complete', ['Visit event site -> https://example.gg/pro-league']],
        ['cancelled', 'Cancelled', []],
    ])('that is %s says so and has the button for it', async (stage, label, links) => {
        await openLeague({ ...league, stage });
        expect(main().getByText(label)).toBeInTheDocument();
        expect(entryLinks()).toEqual(links);
        expect(feeLines()).toEqual(['$40 per team']);
    });

    const dates = { start_date: '2030-01-05', end_date: '2030-02-20', timezone: 'Pacific/Honolulu' };
    it.each<[string, Partial<League>, string[]]>([
        ['its seasons', {}, ['Annual Spring and Fall Seasons']],
        ['both its seasons and dates', dates, ['Annual Spring and Fall Seasons', 'January 5 – February 20, 2030']],
        [
            'only its dates',
            { ...dates, seasons: [], seasonality: 'January 5 - February 20, 2030' },
            ['January 5 – February 20, 2030'],
        ],
        [
            'only its start',
            { ...dates, end_date: null, seasons: [], seasonality: 'January 5, 2030' },
            ['January 5, 2030'],
        ],
        [
            "an older one's season text",
            { seasons: [], season_text: 'Every other month', seasonality: 'Every other month' },
            ['Every other month'],
        ],
    ])('shows %s', async (_case, when, texts) => {
        await openLeague({ ...league, ...when });
        texts.forEach((text) => expect(main().getByText(text)).toBeInTheDocument());
        expect(main().queryAllByText(/2030|Seasons|month/)).toHaveLength(texts.length);
    });
});

it("says which of a League Parent's leagues are underway", async () => {
    const parent: ApiSchema<'LeagueParentsOut'> = {
        event_id: null,
        name: 'Scholars League',
        banner_img: 'banner.webp',
        header_img: 'header.webp',
        verified: false,
        path: 'scholars',
        game: 'Halo',
        leagues: [
            { ...league, name: 'Gold', path: '/scholars/gold', stage: 'underway' },
            { ...league, name: 'Silver', path: '/scholars/silver', stage: 'upcoming' },
        ],
        is_hs: true,
        is_college: false,
        seo_title: null,
        seo_description: null,
    };
    await open('/games/halo/leagues/scholars', { '/events/leagues/Halo/scholars/information': parent });

    const cardOf = (name: string) => {
        const card = main()
            .getAllByRole('link')
            .find((link) => within(link).queryByRole('heading', { name }) && within(link).queryByRole('button'));
        if (!card) throw new Error(`No card for ${name}`);
        return within(card);
    };
    expect(cardOf('Gold').getByText('Underway')).toBeInTheDocument();
    expect(cardOf('Silver').queryByText(/Underway|Upcoming/)).toBeNull();
    expect(main().getByRole('heading', { level: 2, name: 'Scholars League' })).toBeInTheDocument();
});

describe('A tournament', () => {
    const openTournament = (fields: Partial<TournamentPage> = {}) =>
        open('/tournaments/friday-cup', { '/events/tournaments/friday-cup/information': tournamentPage(fields) });
    const hosted: Partial<TournamentPage> = {
        hosting: 'hosted',
        bracket_public_id: 'evt-1',
        url: 'https://www.usync.gg/brackets/evt-1',
        stage: 'registration',
        regions: [],
        skills: [],
        end_date: null,
    };
    const TOURNAMENT_SITE = 'https://example.gg/friday-cup';

    it.each<[string, Partial<TournamentPage>, string, string[]]>([
        ['upcoming', {}, 'Upcoming', [`Join Now -> ${TOURNAMENT_SITE}`]],
        ['underway', { stage: 'underway' }, 'Underway', [`Visit event site -> ${TOURNAMENT_SITE}`]],
        ['completed', { stage: 'complete' }, 'Complete', [`Visit event site -> ${TOURNAMENT_SITE}`]],
        ['cancelled', { stage: 'cancelled' }, 'Cancelled', []],
        ['hosted, taking sign-ups', hosted, 'Registration open', ['Register -> /brackets/evt-1']],
        ['hosted and live', { ...hosted, stage: 'live' }, 'Live', ['View bracket -> /brackets/evt-1']],
        ['hosted, cancelled', { ...hosted, stage: 'cancelled' }, 'Cancelled', ['View bracket -> /brackets/evt-1']],
    ])('that is %s says so and has the button for it', async (_case, fields, stage, links) => {
        await openTournament(fields);
        expect(main().getByText(stage)).toBeInTheDocument();
        expect(entryLinks()).toEqual(links);
    });

    it('shows its name, details, cost and host', async () => {
        await openTournament({ prize_cents: 50_000, prize_basis: 'entrant_based' });

        expect(main().getByRole('heading', { level: 2, name: 'Friday Cup' })).toBeInTheDocument();
        expect(main().getByText('Double elimination.')).toBeInTheDocument();
        expect(feeLines()).toEqual([
            '$25 per player · $100 per team',
            '$500 prize pool · Based on entrants',
            'Prize paid by the host, not uSync',
        ]);
        expect(main().getByRole('link', { name: 'HostCo' })).toHaveAttribute('href', '/profile/hostpub/HostCo');
        expect(pageSeo()).toEqual({
            title: 'uSync | Friday Cup - Call of Duty',
            description: '4v4 Call of Duty tournament.',
            canonicalUrl: 'https://www.usync.gg/tournaments/friday-cup',
        });
    });

    /** The match settings, as "label: value". */
    const settings = () => {
        const region = within(main().getByRole('region', { name: 'Match settings' }));
        const values = region.getAllByRole('definition');
        return region.getAllByRole('term').map((term, index) => `${term.textContent}: ${values[index].textContent}`);
    };

    it('shows its match settings', async () => {
        await openTournament();
        expect(settings()).toEqual([
            'Game: Call of Duty: Black Ops 7',
            'Game mode: Hardpoint',
            'Best of: 3',
            'Platform: Console only',
            'Regions: North America, Europe',
            'Skill levels: Novice, Amateur',
        ]);
    });

    it('is open to all regions and skill levels in so many words', async () => {
        await openTournament({
            regions: ['ALL'],
            skills: ['Novice', 'Amateur', 'Expert', 'Agent', 'Master', 'Challenger'],
        });
        expect(settings()).toEqual(expect.arrayContaining(['Regions: All regions', 'Skill levels: All skill levels']));
    });

    it("leaves out what it doesn't have", async () => {
        await openTournament({ ...hosted, host: null, game_title: null, game_mode: null, platform: 'pc_allowed' });
        expect(settings()).toEqual(['Game: Call of Duty', 'Best of: 3', 'Platform: PC allowed']);
        expect(main().queryByText(/Hosted by|Through/)).toBeNull();
    });

    it.each([
        ['in New York', 'America/New_York', '2027-01-10T01:00:00Z', 'Sat, Jan 9 · 8:00 PM EST'],
        ['further west', 'America/Los_Angeles', '2027-01-10T01:00:00Z', 'Sat, Jan 9 · 5:00 PM PST'],
        ['where it is already the next day', 'UTC', '2027-01-10T01:00:00Z', 'Sun, Jan 10 · 1:00 AM UTC'],
        ['just before the clocks go forward', 'America/New_York', '2027-03-14T06:30:00Z', 'Sun, Mar 14 · 1:30 AM EST'],
        ['just after the clocks go forward', 'America/New_York', '2027-03-14T07:30:00Z', 'Sun, Mar 14 · 3:30 AM EDT'],
        ['just before the clocks go back', 'America/New_York', '2027-11-07T05:30:00Z', 'Sun, Nov 7 · 1:30 AM EDT'],
        ['just after the clocks go back', 'America/New_York', '2027-11-07T06:30:00Z', 'Sun, Nov 7 · 1:30 AM EST'],
    ])("shows its start in the viewer's own time %s", async (_case, timezone, starts_at, text) => {
        inBrowserTimezone(timezone);
        await openTournament({ starts_at });
        expect(main().getByText(text)).toBeInTheDocument();
    });

    it.each(['Pacific/Honolulu', 'Pacific/Kiritimati'])(
        "shows its last day as the host's, to a viewer in %s",
        async (timezone) => {
            inBrowserTimezone(timezone);
            await openTournament();
            expect(main().getByText('Through Jan 10')).toBeInTheDocument();
        },
    );

    it('can be claimed when nobody owns it', async () => {
        await openTournament({ has_owner: false });
        const claim = main().getByText(/Own this event/);
        expect(within(claim).getByRole('link', { name: 'here' })).toHaveAttribute(
            'href',
            '/claim-event/33333333-3333-4333-8333-333333333333',
        );
    });

    it.each<[string, Partial<TournamentPage>]>([
        ['has an owner', { has_owner: true }],
        ['is cancelled', { has_owner: false, stage: 'cancelled' }],
        ['is hosted', { ...hosted, has_owner: false }],
    ])("can't be claimed when it %s", async (_case, fields) => {
        await openTournament(fields);
        expect(main().getByRole('heading', { level: 2, name: 'Friday Cup' })).toBeInTheDocument();
        expect(main().queryByText(/Own this event/)).toBeNull();
    });

    it('goes back to the tournaments page', async () => {
        const view = await openTournament();
        fireEvent.click(main().getByRole('button', { name: 'Back' }));
        await settleAll();
        expect(view.address()).toBe('/tournaments/call-of-duty-tournaments');
    });

    it('is Not Found at a path no tournament has', async () => {
        await open('/tournaments/no-such-cup', {});
        expect(main().getByRole('heading', { name: '404 Not Found' })).toBeInTheDocument();
    });

    it("says when it couldn't be loaded", async () => {
        get.mockRejectedValue({ response: { status: 500 } });
        renderPages(<Site />, ['/tournaments/friday-cup']);
        await settleAll();
        expect(main().getByText(/Unable to load this tournament right now/)).toBeInTheDocument();
    });
});

it('keeps the tournaments page at its own address', async () => {
    await open('/tournaments/call-of-duty-tournaments', {});
    expect(get).not.toHaveBeenCalledWith(expect.stringContaining('/events/tournaments/'));
    expect(main().getByRole('heading', { name: 'CALL OF DUTY' })).toBeInTheDocument();
});
