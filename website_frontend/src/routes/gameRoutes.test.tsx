import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import apiClient from 'services/apiClient';
import { pageSeo } from 'test/pageSeo';
import type { ApiSchema } from 'types/api';
import { gameRoutes } from './gameRoutes';

// What a visitor gets at every game hub and Game Section URL (uSyncgg/home-repository#21). Expected values are
// written out here on purpose: read from the app's own game data, a wrong entry there would pass.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

type Answer = () => Promise<unknown>;

const answers =
    (data: unknown): Answer =>
    () =>
        Promise.resolve(data);
const fails =
    (status: number): Answer =>
    () =>
        Promise.reject({ response: { status } });
const neverAnswers: Answer = () => new Promise(() => {});

// Only these requests are answered, so a page asking for the wrong game gets an error instead of results.
const apiAnswers = (routes: Record<string, Answer>) =>
    get.mockImplementation((path: string) =>
        path in routes ? routes[path]().then((data) => ({ data })) : fails(500)(),
    );

const CurrentUrl = () => <output aria-label="Current URL">{useLocation().pathname}</output>;

const openPage = (path: string, besideThePage?: ReactNode) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <CurrentUserProvider>
                <Routes>
                    {gameRoutes}
                    <Route path="*" element={null} />
                </Routes>
                <CurrentUrl />
                {besideThePage}
            </CurrentUserProvider>
        </MemoryRouter>,
    );

const currentUrl = () => screen.getByRole('status', { name: 'Current URL' }).textContent;
const clickButton = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const linkTargets = (name: string) => screen.getAllByRole('link', { name }).map((link) => link.getAttribute('href'));

beforeEach(() => get.mockReset());

// ---- hubs ------------------------------------------------------------------------

interface Hub {
    path: string;
    request: string;
    title: string;
    heading: string;
    eyebrow: string;
    description: string;
    lans: string | null;
    tournaments: string | null;
}

const HUBS: Hub[] = [
    {
        path: '/games/call-of-duty',
        request: '/events/Call%20of%20Duty/verified',
        title: 'uSync | Call of Duty',
        heading: 'Call of Duty',
        eyebrow: 'Console · Crossplay',
        description:
            'Call of Duty leagues, LANs, wagers, head-to-head, and tournaments. Find every type of competition from every site.',
        lans: '/games/call-of-duty/lans',
        tournaments: '/tournaments/call-of-duty-tournaments',
    },
    {
        path: '/games/CS2',
        request: '/events/CS2/verified',
        title: 'uSync | Counter-Strike',
        heading: 'Counter-Strike 2',
        eyebrow: 'PC',
        description:
            'Counter-Strike 2 Leagues, LANs, Wagers, Head-To-Head, and Tournaments all in one place. Try the true competitive experience today.',
        lans: null,
        tournaments: null,
    },
    {
        path: '/games/halo',
        request: '/events/Halo/verified',
        title: 'uSync | Halo',
        heading: 'Halo Infinite',
        eyebrow: 'Console · Crossplay',
        description:
            'Halo and Halo Infinite LANs, leagues, wagers, tournaments, and head-to-head matches from across the globe. Find your next event today.',
        lans: '/games/halo/lans',
        tournaments: null,
    },
    {
        path: '/games/LoL',
        request: '/events/League%20of%20Legends/verified',
        title: 'uSync | League of Legends',
        heading: 'League of Legends',
        eyebrow: 'PC',
        description:
            'League of Legends LANs, leagues, tournaments, head-to-head, and wagers from every site on Google. Earn money playing League of Legends.',
        lans: '/games/LoL/lans',
        tournaments: null,
    },
    {
        path: '/games/RocketLeague',
        request: '/events/Rocket%20League/verified',
        title: 'uSync | Rocket League',
        heading: 'Rocket League',
        eyebrow: 'PC · Console · Crossplay',
        description:
            'Rocket League tournaments, leagues, LANs, head-to-head, and wagers to make money playing RL. Compete in events to prove your skill.',
        lans: null,
        tournaments: null,
    },
    {
        path: '/games/Valorant',
        request: '/events/Valorant/verified',
        title: 'uSync | Valorant',
        heading: 'Valorant',
        eyebrow: 'PC',
        description:
            'Find Valorant esports events. Browse head-to-head scrim finders, leagues, and wager platforms for Valorant players of all skill levels.',
        lans: null,
        tournaments: null,
    },
    {
        path: '/games/warzone',
        request: '/events/Warzone/verified',
        title: 'uSync | Warzone',
        heading: 'Call of Duty: Warzone',
        eyebrow: 'Console · Crossplay',
        description:
            'Find Warzone esports events. Browse head-to-head matches, LAN events, leagues, and wager platforms for Call of Duty Warzone players of all skill levels.',
        lans: '/games/warzone/lans',
        tournaments: null,
    },
];

const NO_VERIFIED_EVENTS = /^No verified organizers on this title yet/;

describe.each(HUBS)('the hub at $path', (hub) => {
    const tile = (name: string) => screen.getByRole('link', { name });

    it('has its SEO copy and heading', async () => {
        apiAnswers({ [hub.request]: answers({}) });
        openPage(hub.path);
        await screen.findByText(NO_VERIFIED_EVENTS);

        expect(pageSeo()).toEqual({
            title: hub.title,
            description: hub.description,
            canonicalUrl: `https://www.usync.gg${hub.path}`,
        });
        expect(screen.getByRole('heading', { name: hub.heading })).toBeInTheDocument();
        expect(screen.getByText(hub.eyebrow)).toBeInTheDocument();
        expect(screen.getByText(hub.description)).toBeInTheDocument();
    });

    it('links to the Game Sections the game has and greys out the rest', async () => {
        apiAnswers({ [hub.request]: answers({}) });
        openPage(hub.path);
        await screen.findByText(NO_VERIFIED_EVENTS);

        const tiles = [
            { name: 'Leagues Multi-week seasons with standings', path: `${hub.path}/leagues` },
            { name: 'LANs In-person events', path: hub.lans },
            { name: 'Online Tournaments Bracket play, credits or free entry', path: hub.tournaments },
            { name: 'Wagers Stake-based matches through a verified host', path: `${hub.path}/wagers` },
            { name: 'Head-to-Head Challenge a specific opponent', path: `${hub.path}/head-to-head` },
        ];
        const shown = tiles.map(({ name }) => ({
            name,
            path: tile(name).getAttribute('href'),
            greyedOut: tile(name).classList.contains('disabled'),
        }));
        expect(shown).toEqual(
            tiles.map(({ name, path }) => ({ name, path: path ?? '/Comingsoon', greyedOut: path === null })),
        );
    });

    it("links the game's verified events to their own pages", async () => {
        const verified = (name: string, path: string) => ({ name, path, banner_img: 'banner.webp', verified: true });
        apiAnswers({
            [hub.request]: answers({
                league_parent_events: [verified('Verified Division', 'verified-division')],
                league_events: [verified('Verified League', 'verified-league')],
                wager_events: [verified('Verified Wager', 'verified-wager')],
                xp_events: [verified('Verified Ladder', 'verified-ladder')],
                lan_events: [verified('Verified LAN', 'verified-lan')],
            }),
        });
        openPage(hub.path);
        await screen.findByRole('heading', { name: 'Verified LAN' });

        // Each banner's title and image are links.
        const eventLinks = screen.getAllByRole('link').map((link) => link.getAttribute('href') ?? '');
        expect(eventLinks.filter((path) => path.includes('/verified-'))).toEqual([
            `${hub.path}/leagues/verified-division`,
            `${hub.path}/leagues/verified-division`,
            `${hub.path}/leagues/verified-league`,
            `${hub.path}/leagues/verified-league`,
            `${hub.path}/wagers/verified-wager`,
            `${hub.path}/wagers/verified-wager`,
            `${hub.path}/head-to-head/verified-ladder`,
            `${hub.path}/head-to-head/verified-ladder`,
            '/lans/verified-lan',
            '/lans/verified-lan',
        ]);
        expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
            'All Leagues',
            'More Info',
            'More Info',
            'More Info',
            'More Info',
        ]);
        // The line under each banner's image.
        const labels = screen.getAllByText(/^(Leagues|Wagers|Head.to.Head|LANs)$/, { selector: 'p' });
        expect(labels.map((label) => label.textContent)).toEqual([
            'Leagues',
            'Leagues',
            'Wagers',
            'Head-to-Head',
            'LANs',
        ]);
    });
});

// ---- Game Sections ---------------------------------------------------------------

type SectionKind = 'leagues' | 'lans' | 'wagers' | 'head-to-head';

interface SectionPage {
    kind: SectionKind;
    path: string;
    request: string;
    title: string;
    heading: string | null;
    description: string;
}

const LEAGUES: SectionPage[] = [
    {
        kind: 'leagues',
        path: '/games/call-of-duty/leagues',
        request: '/events/leagues/Call%20of%20Duty',
        title: 'uSync | Call of Duty Leagues',
        heading: 'Call of Duty Leagues',
        description:
            'Call of Duty leagues for amateur players looking for high level competition. Every Call of Duty league in one place.',
    },
    {
        kind: 'leagues',
        path: '/games/CS2/leagues',
        request: '/events/leagues/CS2',
        title: 'uSync | Counter-Strike Leagues',
        heading: 'Counter-Strike 2 Leagues',
        description:
            'Counter-Strike 2 leagues to prove your CS2 talent and compete like the pros. Join a league today and win huge cash prize pools.',
    },
    {
        kind: 'leagues',
        path: '/games/halo/leagues',
        request: '/events/leagues/Halo',
        title: 'uSync | Halo Leagues',
        heading: 'Halo Leagues',
        description:
            'Halo esports leagues. Find all of the Halo leagues happening in one place. Find your event today.',
    },
    {
        kind: 'leagues',
        path: '/games/LoL/leagues',
        request: '/events/leagues/League%20of%20Legends',
        title: 'uSync | League of Legends Leagues',
        heading: 'League of Legends Leagues',
        description:
            'League of Legends leagues. Compete for cash prizes. Sign up based on your in-game rank and elevate your league status forever.',
    },
    {
        kind: 'leagues',
        path: '/games/RocketLeague/leagues',
        request: '/events/leagues/Rocket%20League',
        title: 'uSync | Rocket League Leagues',
        heading: 'Rocket League Leagues',
        description:
            'Every single Rocket League league from across the world. Find what league suits your playstyle whether you are an amateur player, high school student, or a college student.',
    },
    {
        kind: 'leagues',
        path: '/games/Valorant/leagues',
        request: '/events/leagues/Valorant',
        title: 'uSync | Valorant Leagues',
        heading: 'Valorant Leagues',
        description:
            'Find Valorant leagues for all skill levels. Browse corporate, collegiate, and high school Valorant leagues including NECC, CECC, College Valorant League, and more.',
    },
    {
        kind: 'leagues',
        path: '/games/warzone/leagues',
        request: '/events/leagues/Warzone',
        title: 'uSync | Warzone Leagues',
        heading: 'Warzone Leagues',
        description:
            'Find Warzone leagues. Browse competitive Call of Duty Warzone league opportunities for players looking to compete in organized team play.',
    },
];

const LANS: SectionPage[] = [
    {
        kind: 'lans',
        path: '/games/call-of-duty/lans',
        request: '/events/lans/Call%20of%20Duty',
        title: 'uSync | Call of Duty LANs',
        heading: null,
        description:
            'Call of Duty LAN tournaments near you. Find the closest Call of Duty LANs to where you live and work. Every LAN going on near you.',
    },
    {
        kind: 'lans',
        path: '/games/halo/lans',
        request: '/events/lans/Halo',
        title: 'uSync | Halo LANs',
        heading: null,
        description: 'Halo LAN tournaments near you and across the world. Find the closest Halo LAN to you today.',
    },
    {
        kind: 'lans',
        path: '/games/LoL/lans',
        request: '/events/lans/League%20of%20Legends',
        title: 'uSync | League of Legends LANs',
        heading: null,
        description: 'League of Legends LANs near you. Find a LAN that is closest to you on our world renown LAN map.',
    },
    {
        kind: 'lans',
        path: '/games/warzone/lans',
        request: '/events/lans/Warzone',
        title: 'uSync | Warzone LANs',
        heading: null,
        description:
            'Find Warzone LAN events near you. Browse in-person Call of Duty Warzone LAN tournaments and events happening across North America and beyond.',
    },
];

const WAGERS: SectionPage[] = [
    {
        kind: 'wagers',
        path: '/games/call-of-duty/wagers',
        request: '/events/wagers/Call%20of%20Duty',
        title: 'uSync | Call of Duty Wagers',
        heading: 'Wagers',
        description:
            'Wagers for Call of Duty from every website out there. Find the best website to play Call of Duty wagers.',
    },
    {
        kind: 'wagers',
        path: '/games/CS2/wagers',
        request: '/events/wagers/CS2',
        title: 'uSync | Counter-Strike Wagers',
        heading: 'Wagers',
        description:
            'Wagers for Counter-Strike 2 players looking to make money gaming. Play for $ and showcase your earnings.',
    },
    {
        kind: 'wagers',
        path: '/games/halo/wagers',
        request: '/events/wagers/Halo',
        title: 'uSync | Halo Wagers',
        heading: 'Wagers',
        description: 'Halo wager matches. Join today and play Halo for money and make a living while gaming.',
    },
    {
        kind: 'wagers',
        path: '/games/LoL/wagers',
        request: '/events/wagers/League%20of%20Legends',
        title: 'uSync | League of Legends Wagers',
        heading: 'Wagers',
        description:
            'Wagers for League of Legends. Play cash matches against other players or other teams and make money playing league.',
    },
    {
        kind: 'wagers',
        path: '/games/RocketLeague/wagers',
        request: '/events/wagers/Rocket%20League',
        title: 'uSync | Rocket League Wagers',
        heading: 'Wagers',
        description:
            'Find the best Rocket League wager sites. Compare platforms like Checkmate Gaming, Gamer Saloon, and Ewagers to wager on your Rocket League skills.',
    },
    {
        kind: 'wagers',
        path: '/games/Valorant/wagers',
        request: '/events/wagers/Valorant',
        title: 'uSync | Valorant Wagers',
        heading: 'Wagers',
        description:
            'Find Valorant wager platforms. Compare Ewagers for Valorant money matches. Wager on your Valorant skills against other players worldwide.',
    },
    {
        kind: 'wagers',
        path: '/games/warzone/wagers',
        request: '/events/wagers/Warzone',
        title: 'uSync | Warzone Wagers',
        heading: 'Wagers',
        description:
            'Find the best Warzone wager platforms. Compare Checkmate Gaming, 1v1 Me, Gamer Saloon, and Ewagers to wager on your Call of Duty Warzone skills.',
    },
];

const HEAD_TO_HEAD: SectionPage[] = [
    {
        kind: 'head-to-head',
        path: '/games/call-of-duty/head-to-head',
        request: '/events/head-to-head/Call%20of%20Duty',
        title: 'uSync | Call of Duty Head-to-Head',
        heading: 'Head-to-Head',
        description: 'Call of Duty XP and ladder matches. Free competitive cod esports matches to improve your skill.',
    },
    {
        kind: 'head-to-head',
        path: '/games/CS2/head-to-head',
        request: '/events/head-to-head/CS2',
        title: 'uSync | Counter-Strike Head-to-Head',
        heading: 'Head-to-Head',
        description:
            'Counter-Strike 2 XP matches. Find every provider across the globe to choose the best competition for your playstyle.',
    },
    {
        kind: 'head-to-head',
        path: '/games/halo/head-to-head',
        request: '/events/head-to-head/Halo',
        title: 'uSync | Halo Head-to-Head',
        heading: 'Head-to-Head',
        description:
            'Halo XP Matches. Find free to play head-to-head matches to become better overall at competitive Halo.',
    },
    {
        kind: 'head-to-head',
        path: '/games/LoL/head-to-head',
        request: '/events/head-to-head/League%20of%20Legends',
        title: 'uSync | League of Legends Head-to-Head',
        heading: 'Head-to-Head',
        description:
            'League of Legends XP matches and scrims. Find every scrim across the world to ensure you have the highest quality practice.',
    },
    {
        kind: 'head-to-head',
        path: '/games/RocketLeague/head-to-head',
        request: '/events/head-to-head/Rocket%20League',
        title: 'uSync | Rocket League Head-to-Head',
        heading: 'Head-to-Head',
        description:
            'Rocket League free to play scrim, XP, and head to head matches. Compete for free and climb the ladder to improve your Rocket League skills or simply to have fun.',
    },
    {
        kind: 'head-to-head',
        path: '/games/Valorant/head-to-head',
        request: '/events/head-to-head/Valorant',
        title: 'uSync | Valorant Head-to-Head',
        heading: 'Head-to-Head',
        description:
            'Find the best Valorant scrim and head-to-head platforms. Compare Gankster GG, Esport Scrim, Collegiate Valorant Hub, and Pracc for practice matches.',
    },
    {
        kind: 'head-to-head',
        path: '/games/warzone/head-to-head',
        request: '/events/head-to-head/Warzone',
        title: 'uSync | Warzone Head-to-Head',
        heading: 'Head-to-Head',
        description:
            'Find Warzone head-to-head match platforms. Compare Checkmate Gaming for competitive Warzone matches and ladders with prizes based on your record.',
    },
];

const WORDING = {
    leagues: {
        loading: 'Loading leagues...',
        error: 'Unable to load leagues right now.',
        empty: 'No Active Leagues - Please Check Back Later',
        noMatch: 'No leagues match your filters.',
    },
    lans: {
        loading: 'Loading LANs...',
        error: 'Unable to load LANs right now.',
        empty: 'None Upcoming - Please Check Back Tomorrow',
        noMatch: 'No results match your filters.',
    },
    wagers: {
        loading: 'Loading wagers...',
        error: 'Unable to load wagers right now.',
        empty: 'No results match your filters.',
        noMatch: 'No results match your filters.',
    },
    'head-to-head': {
        loading: 'Loading head-to-head platforms...',
        error: 'Unable to load head-to-head platforms right now.',
        empty: 'No results match your filters.',
        noMatch: 'No results match your filters.',
    },
};

const RATE_LIMITED = "You're making requests too quickly. Please wait a minute and try again.";

type League = Pick<
    ApiSchema<'LeaguesOut'>,
    'name' | 'path' | 'banner_img' | 'verified' | 'region' | 'is_college' | 'is_hs'
>;
type DivisionHost = Pick<
    ApiSchema<'LeagueParentsOut'>,
    'name' | 'path' | 'banner_img' | 'verified' | 'is_college' | 'is_hs'
> & { leagues: Pick<ApiSchema<'LeaguesOut'>, 'region'>[] };
type Lan = Pick<ApiSchema<'LansOut'>, 'name' | 'path' | 'banner_img' | 'verified' | 'location' | 'lat' | 'long'>;
type Platform = Pick<ApiSchema<'WagersOut'>, 'name' | 'path' | 'banner_img' | 'verified'>;

const platform = (name: string, verified: boolean): Platform => ({
    name,
    path: name.toLowerCase().replace(' ', '-'),
    banner_img: 'banner.webp',
    verified,
});

const BRAVO = platform('Bravo Arena', false);
const CHARLIE = platform('Charlie Circuit', true);
const ALPHA = platform('Alpha Academy', false);
const DELTA = platform('Delta Divisions', true);

const SINGLE_LEAGUE: League = { ...BRAVO, region: 'EU', is_college: false, is_hs: false };
const DIVISION_HOST: DivisionHost = { ...DELTA, is_college: false, is_hs: false, leagues: [{ region: 'SA' }] };
const LEAGUE_RESULTS: (League | DivisionHost)[] = [
    SINGLE_LEAGUE,
    { ...CHARLIE, region: 'NA', is_college: true, is_hs: false },
    { ...ALPHA, region: 'NA', is_college: false, is_hs: true },
    DIVISION_HOST,
];

const LAN_RESULTS: Lan[] = [
    { ...BRAVO, location: 'Richmond, VA', lat: 37.5, long: -77.4 },
    { ...CHARLIE, location: 'Dallas, TX', lat: 32.8, long: -96.8 },
    { ...ALPHA, location: 'Austin, TX', lat: 30.3, long: -97.7 },
    // A LAN without coordinates is listed but has no place on the map.
    { ...DELTA, location: 'Toronto, ON', lat: 0, long: 0 },
];

const RESULTS = {
    leagues: LEAGUE_RESULTS,
    lans: LAN_RESULTS,
    wagers: [BRAVO, CHARLIE, ALPHA, DELTA],
    'head-to-head': [BRAVO, CHARLIE, ALPHA, DELTA],
};

const FEATURED_ORDER = ['Charlie Circuit', 'Delta Divisions', 'Bravo Arena', 'Alpha Academy'];

// Each result's name is a top-level heading, and nothing else on these pages is while there are results.
const shownResults = () => screen.queryAllByRole('heading', { level: 1 }).map((heading) => heading.textContent);

const openWithResults = async (page: SectionPage) => {
    apiAnswers({ [page.request]: answers(RESULTS[page.kind]) });
    openPage(page.path);
    await screen.findByRole('heading', { name: 'Bravo Arena' });
};

const sortBy = (label: string) => {
    const option = screen.getByRole<HTMLOptionElement>('option', { name: label });
    fireEvent.change(screen.getByRole('combobox', { name: 'Sort by' }), { target: { value: option.value } });
};

describe.each([...LEAGUES, ...LANS, ...WAGERS, ...HEAD_TO_HEAD])('$path', (page) => {
    const wording = WORDING[page.kind];

    it('has its SEO copy and heading', async () => {
        await openWithResults(page);

        expect(pageSeo()).toEqual({
            title: page.title,
            description: page.description,
            canonicalUrl: `https://www.usync.gg${page.path}`,
        });
        const headings = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
        expect(headings.filter((heading) => heading !== 'Hosted on uSync')).toEqual(
            page.heading === null ? [] : [page.heading],
        );
    });

    it("links each of the game's results to its own page", async () => {
        await openWithResults(page);
        const resultsPath = page.kind === 'lans' ? '/lans' : page.path;

        expect(get.mock.calls.map(([path]) => path).filter((path) => path.startsWith('/events/'))).toEqual([
            page.request,
        ]);
        expect(linkTargets('Bravo Arena')).toEqual([`${resultsPath}/bravo-arena`, `${resultsPath}/bravo-arena`]);
        expect(linkTargets('Delta Divisions')).toEqual([
            `${resultsPath}/delta-divisions`,
            `${resultsPath}/delta-divisions`,
        ]);
    });

    it('sorts by featured, with verified results first, or by name', async () => {
        await openWithResults(page);
        expect(shownResults()).toEqual(FEATURED_ORDER);

        sortBy('Name A–Z');
        expect(shownResults()).toEqual(['Alpha Academy', 'Bravo Arena', 'Charlie Circuit', 'Delta Divisions']);

        sortBy('Name Z–A');
        expect(shownResults()).toEqual(['Delta Divisions', 'Charlie Circuit', 'Bravo Arena', 'Alpha Academy']);

        sortBy('Featured');
        expect(shownResults()).toEqual(FEATURED_ORDER);
    });

    it('shows only verified results until the filters are cleared', async () => {
        await openWithResults(page);
        expect(screen.getByText('4 results')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();

        clickButton('Verified only');
        expect(shownResults()).toEqual(['Charlie Circuit', 'Delta Divisions']);
        expect(screen.getByText('2 results')).toBeInTheDocument();

        clickButton('Clear all');
        expect(shownResults()).toEqual(FEATURED_ORDER);
        expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
    });

    it('says when no result matches the filters', async () => {
        apiAnswers({ [page.request]: answers([RESULTS[page.kind][0]]) });
        openPage(page.path);
        await screen.findByRole('heading', { name: 'Bravo Arena' });

        clickButton('Verified only');
        expect(screen.getByText(wording.noMatch)).toBeInTheDocument();
        expect(shownResults()).toEqual([]);
        expect(screen.getByText('0 results')).toBeInTheDocument();
    });

    it('says when there is nothing to list', async () => {
        apiAnswers({ [page.request]: answers([]) });
        openPage(page.path);

        expect(await screen.findByText(wording.empty)).toBeInTheDocument();
    });

    it('says it is loading', async () => {
        apiAnswers({ [page.request]: neverAnswers });
        openPage(page.path);

        expect(await screen.findByText(wording.loading)).toBeInTheDocument();
    });

    it.each([
        ['the results fail to load', 500, wording.error],
        ['the visitor is rate limited', 429, RATE_LIMITED],
    ])('says when %s', async (_reason, status, message) => {
        apiAnswers({ [page.request]: fails(status) });
        openPage(page.path);

        expect(await screen.findByText(message)).toBeInTheDocument();
    });
});

// ---- what only some Game Sections have ---------------------------------------------

describe.each(LEAGUES)('$path', (page) => {
    it('filters by one or more regions', async () => {
        await openWithResults(page);

        clickButton('SA');
        expect(shownResults()).toEqual(['Delta Divisions']);

        clickButton('EU');
        expect(shownResults()).toEqual(['Delta Divisions', 'Bravo Arena']);

        clickButton('SA');
        expect(shownResults()).toEqual(['Bravo Arena']);

        clickButton('Clear all');
        expect(shownResults()).toEqual(FEATURED_ORDER);
    });

    it.each([
        ['a host of League Divisions', DIVISION_HOST, 'All Leagues', 'delta-divisions'],
        ['a single league', SINGLE_LEAGUE, 'More Info', 'bravo-arena'],
    ])("opens %s from its banner's button", async (_kind, league, buttonLabel, slug) => {
        apiAnswers({ [page.request]: answers([league]) });
        openPage(page.path);
        await screen.findByRole('heading', { name: league.name });

        clickButton(buttonLabel);

        expect(currentUrl()).toBe(`${page.path}/${slug}`);
        expect(await screen.findByText('Unable to load this league right now.')).toBeInTheDocument();
        expect(get).toHaveBeenLastCalledWith(`${page.request}/${slug}/information`);
    });
});

describe.each(LEAGUES)('$path', (page) => {
    it('filters by one or more League Types', async () => {
        await openWithResults(page);
        expect(screen.getByText('League Type')).toBeInTheDocument();
        expect(screen.getByText('NA | Collegiate')).toBeInTheDocument();
        expect(screen.getByText('NA | High School')).toBeInTheDocument();

        clickButton('High School');
        expect(shownResults()).toEqual(['Alpha Academy']);

        clickButton('Collegiate');
        expect(shownResults()).toEqual(['Charlie Circuit', 'Alpha Academy']);

        clickButton('Verified only');
        expect(shownResults()).toEqual(['Charlie Circuit']);

        clickButton('Clear all');
        expect(shownResults()).toEqual(FEATURED_ORDER);
    });

    it.each([
        ['leagues load', neverAnswers, 'Loading leagues...'],
        ['leagues fail to load', fails(500), 'Unable to load leagues right now.'],
        ['there are no leagues', answers([]), 'No Active Leagues - Please Check Back Later'],
    ])('shows its filters while %s', async (_state, answer, message) => {
        apiAnswers({ [page.request]: answer });
        openPage(page.path);
        await screen.findByText(message);

        expect(screen.getByRole('button', { name: 'Collegiate' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Verified only' })).toBeInTheDocument();
    });
});

const MAP_LABELS: Record<string, string> = {
    '/games/call-of-duty/lans': 'Call of Duty',
    '/games/halo/lans': 'Halo',
    '/games/LoL/lans': 'League of Legends',
    '/games/warzone/lans': 'Warzone',
};

describe.each(LANS)('$path', (page) => {
    it('filters by one or more states', async () => {
        await openWithResults(page);
        expect(screen.getByText('Richmond, VA')).toBeInTheDocument();

        clickButton('TX');
        expect(shownResults()).toEqual(['Charlie Circuit', 'Alpha Academy']);

        clickButton('VA');
        expect(shownResults()).toEqual(['Charlie Circuit', 'Bravo Arena', 'Alpha Academy']);

        clickButton('TX');
        expect(shownResults()).toEqual(['Bravo Arena']);

        clickButton('Clear all');
        expect(shownResults()).toEqual(FEATURED_ORDER);
    });

    it("maps the game's LANs that have coordinates", async () => {
        await openWithResults(page);
        expect(screen.getByRole('button', { name: MAP_LABELS[page.path] })).toBeInTheDocument();

        fireEvent.click(screen.getByTitle('Browse events'));

        expect(screen.getByRole('button', { name: 'Bravo Arena' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Charlie Circuit' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Alpha Academy' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Delta Divisions' })).toBeNull();
    });

    it("opens a LAN from its banner's button", async () => {
        apiAnswers({ [page.request]: answers([LAN_RESULTS[0]]) });
        openPage(page.path);
        await screen.findByRole('heading', { name: 'Bravo Arena' });

        clickButton('More Info');

        expect(currentUrl()).toBe('/lans/bravo-arena');
    });
});

describe.each([...WAGERS, ...HEAD_TO_HEAD])('$path', (page) => {
    it("opens a Listed Platform from its banner's button", async () => {
        apiAnswers({ [page.request]: answers([BRAVO]) });
        openPage(page.path);
        await screen.findByRole('heading', { name: 'Bravo Arena' });

        clickButton('More Info');

        expect(currentUrl()).toBe(`${page.path}/bravo-arena`);
        expect(await screen.findByText('Unable to load this platform right now.')).toBeInTheDocument();
        expect(get).toHaveBeenLastCalledWith(`${page.request}/bravo-arena`);
    });
});

describe('Hosted Events', () => {
    it.each([
        ['/games/call-of-duty/leagues', 'game=call_of_duty&type=league'],
        ['/games/CS2/leagues', 'game=cs2&type=league'],
        ['/games/halo/leagues', 'game=halo&type=league'],
        ['/games/LoL/leagues', 'game=league_of_legends&type=league'],
        ['/games/RocketLeague/leagues', 'game=rocket_league&type=league'],
        ['/games/Valorant/leagues', 'game=valorant&type=league'],
        ['/games/warzone/leagues', 'game=warzone&type=league'],
        ['/games/call-of-duty/lans', 'game=call_of_duty&type=lan'],
        ['/games/halo/lans', 'game=halo&type=lan'],
        ['/games/LoL/lans', 'game=league_of_legends&type=lan'],
        ['/games/warzone/lans', 'game=warzone&type=lan'],
    ])("%s lists its game's Hosted Events", async (path, query) => {
        const hostedEvent: ApiSchema<'HostedEventCard'> = {
            id: 'evt-1',
            name: 'Friday Night 4s',
            eventType: 'league',
            hostProfile: 'hostpub',
            hostName: 'Static Gaming',
            game: 'Halo',
            gameTitle: 'Halo Infinite',
            gameMode: 'Slayer',
            format: 'single_elim',
            formatLabel: 'Single Elimination',
            teamSize: '4v4',
            startsAt: '2026-11-28T01:00:00+00:00',
            platform: 'console_only',
            locationType: 'online',
            venue: '',
            entryFeeCents: null,
            prizeFunding: null,
            guaranteeCents: null,
            poolCents: 0,
            signedUp: 3,
            maxEntrants: 16,
            stage: 'registration',
            verified: false,
            lat: null,
            long: null,
            pinIsApproximate: false,
            bannerImg: '',
            headerImg: '',
            headerImgIsDefault: true,
        };
        apiAnswers({
            [`/brackets/discover?${query}&limit=6`]: answers({ events: [hostedEvent], nextCursor: null }),
        });
        openPage(path);

        expect(await screen.findByRole('link', { name: 'Friday Night 4s' })).toHaveAttribute('href', '/brackets/evt-1');
    });
});

describe('moving straight from one game to another', () => {
    it.each([
        ['leagues', LEAGUES],
        ['lans', LANS],
        ['wagers', WAGERS],
        ['head-to-head', HEAD_TO_HEAD],
    ])('starts its %s without the sort and filters picked for the first game', async (_kind, [from, to]) => {
        apiAnswers({ [from.request]: answers(RESULTS[from.kind]), [to.request]: answers(RESULTS[to.kind]) });
        openPage(from.path, <Link to={to.path}>Next game</Link>);
        await screen.findByRole('heading', { name: 'Bravo Arena' });
        sortBy('Name Z–A');
        clickButton('Verified only');

        fireEvent.click(screen.getByRole('link', { name: 'Next game' }));

        await screen.findByRole('heading', { name: 'Bravo Arena' });
        expect(get).toHaveBeenCalledWith(to.request);
        expect(shownResults()).toEqual(FEATURED_ORDER);
    });
});

describe('unknown paths under a game', () => {
    it.each([
        ...HUBS.map(({ path }) => `${path}/no-such-page`),
        ...HUBS.map(({ path }) => `${path}/tournaments`),
        // Sections these games don't have.
        '/games/CS2/lans',
        '/games/RocketLeague/lans',
        '/games/Valorant/lans',
        // A LAN's own page is /lans/some-lan, whichever game it's for.
        '/games/halo/lans/some-lan',
    ])('%s shows NotFound', (path) => {
        openPage(path);

        expect(screen.getByRole('heading', { name: '404 Not Found' })).toBeInTheDocument();
        expect(document.title).toBe('uSync | Page Not Found');
        expect(get).not.toHaveBeenCalled();
    });
});
