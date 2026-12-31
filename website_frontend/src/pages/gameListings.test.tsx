import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import axios from 'axios';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import Navbar from 'components/Navbar/Navbar';
import { CurrentUserProvider } from 'hooks';
import apiClient from 'services/apiClient';
import { settle } from 'test/settle';
import { EventsCard } from './Accounts/Profile/ProfileSections';
import { PlayerStats } from './Accounts/Profile/PlayerStats';
import { Games } from './Games';
import { AllLans } from './Games/Conventions/AllLans';
import { LanDetail } from './Games/Shared/LanDetail';
import { Home } from './Home';
import { Lans } from './Lans';
import { Leagues } from './Leagues';
import { Tournaments } from './Tournaments';

// Every place outside a game's own pages that lists games or links into their Game Sections. Expected values are
// written out here on purpose: read from the app's own game data, a wrong entry there would pass.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = apiClient.get as jest.Mock;

const apiAnswers = (answers: Record<string, unknown>) =>
    get.mockImplementation((path: string) =>
        path in answers ? Promise.resolve({ data: answers[path] }) : Promise.reject({ response: { status: 404 } }),
    );

const CurrentUrl = () => <output aria-label="Current URL">{useLocation().pathname}</output>;

const open = async (path: string) => {
    render(
        <MemoryRouter initialEntries={[path]}>
            <CurrentUserProvider>
                <Navbar />
                <main>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/games" element={<Games />} />
                        <Route path="/leagues" element={<Leagues />} />
                        <Route path="/lans" element={<Lans />} />
                        <Route path="/tournaments" element={<Tournaments />} />
                        <Route path="/lans/all" element={<AllLans />} />
                        <Route path="/lans/*" element={<LanDetail />} />
                        <Route path="*" element={null} />
                    </Routes>
                </main>
                <CurrentUrl />
            </CurrentUserProvider>
        </MemoryRouter>,
    );
    await settle();
};

const page = () => within(screen.getByRole('main'));
const linkTo = (link: HTMLElement) => `${link.textContent} -> ${link.getAttribute('href')}`;

beforeEach(() => {
    get.mockReset();
    sessionStorage.clear();
    apiAnswers({});
    // The home page's tournaments don't go through the API client.
    jest.spyOn(axios, 'get').mockResolvedValue({ data: [] });
});

it('lists every game with leagues or LANs in the navbar dropdowns', async () => {
    await open('/nowhere');

    const links = within(screen.getByRole('banner'))
        .getAllByRole('link')
        .map(linkTo)
        .filter((link) => /-> \/(games\/|leagues|lans|other-lans)/.test(link));
    expect(links).toEqual([
        'Leagues ▾ -> /leagues',
        'Call of Duty -> /games/call-of-duty/leagues',
        'Warzone -> /games/warzone/leagues',
        'Halo -> /games/halo/leagues',
        'League of Legends -> /games/LoL/leagues',
        'Rocket League -> /games/RocketLeague/leagues',
        'Valorant -> /games/Valorant/leagues',
        'Counter-Strike 2 -> /games/CS2/leagues',
        'LANs ▾ -> /lans',
        'Call of Duty -> /games/call-of-duty/lans',
        'Warzone -> /games/warzone/lans',
        'Halo -> /games/halo/lans',
        'League of Legends -> /games/LoL/lans',
        'Other / Conventions -> /other-lans',
    ]);
});

describe('the catalogs', () => {
    const cards = () =>
        page()
            .getAllByRole('link')
            .map(linkTo)
            .filter((link) => /-> \/(games\/|tournaments\/)/.test(link));

    it.each([
        [
            '/games',
            [
                'Call of DutyLeagues/LANs/Tournaments/Wagers/Head-to-Head -> /games/call-of-duty',
                'WarzoneLeagues/LANs/Wagers/Head-to-Head -> /games/warzone',
                'HaloLeagues/LANs/Wagers/Head-to-Head -> /games/halo',
                'League of LegendsLeagues/LANs/Wagers/Head-to-Head -> /games/LoL',
                'Rocket LeagueLeagues/Wagers/Head-to-Head -> /games/RocketLeague',
                'ValorantLeagues/Wagers/Head-to-Head -> /games/Valorant',
                'Counter-Strike 2Leagues/Wagers/Head-to-Head -> /games/CS2',
            ],
        ],
        [
            '/leagues',
            [
                'Call of DutyLeagues -> /games/call-of-duty/leagues',
                'WarzoneLeagues -> /games/warzone/leagues',
                'HaloLeagues -> /games/halo/leagues',
                'League of LegendsLeagues -> /games/LoL/leagues',
                'Rocket LeagueLeagues -> /games/RocketLeague/leagues',
                'ValorantLeagues -> /games/Valorant/leagues',
                'Counter-Strike 2Leagues -> /games/CS2/leagues',
            ],
        ],
        [
            '/lans',
            [
                'Call of DutyLANs -> /games/call-of-duty/lans',
                'WarzoneLANs -> /games/warzone/lans',
                'HaloLANs -> /games/halo/lans',
                'League of LegendsLANs -> /games/LoL/lans',
            ],
        ],
        ['/tournaments', ['Call of DutyTournaments -> /tournaments/call-of-duty-tournaments']],
    ])('%s lists its games and what each one has', async (path, expected) => {
        await open(path);
        expect(cards()).toEqual(expected);
    });

    it('filters by genre, and finds a game by name or nickname', async () => {
        await open('/games');
        const search = page().getByPlaceholderText('Search titles');

        fireEvent.click(page().getByRole('button', { name: 'FPS' }));
        expect(cards().map((card) => card.split(' -> ')[1])).toEqual([
            '/games/call-of-duty',
            '/games/halo',
            '/games/Valorant',
            '/games/CS2',
        ]);

        fireEvent.change(search, { target: { value: 'counter' } });
        await waitFor(() => expect(cards()).toEqual([expect.stringContaining('/games/CS2')]));

        fireEvent.change(search, { target: { value: 'cod' } });
        await waitFor(() => expect(cards()).toEqual([expect.stringContaining('/games/call-of-duty')]));
    });

    it("links verified organizers to their game's section", async () => {
        apiAnswers({
            '/events/CS2/verified': {
                league_events: [{ name: 'Verified League', path: 'verified-league' }],
                wager_events: [{ name: 'Verified Wager', path: 'verified-wager' }],
            },
        });
        await open('/games');

        expect(await screen.findByRole('link', { name: /Verified League/ })).toHaveAttribute(
            'href',
            '/games/CS2/leagues/verified-league',
        );
        expect(screen.getByRole('link', { name: /Verified Wager/ })).toHaveAttribute(
            'href',
            '/games/CS2/wagers/verified-wager',
        );
    });

    it("links verified league organizers to their game's leagues", async () => {
        apiAnswers({
            '/events/leagues/verified/event/type': {
                league_events: [{ name: 'Verified League', path: 'verified-league', game: 'CS2' }],
            },
        });
        await open('/leagues');

        expect(await screen.findByRole('link', { name: /Verified League/ })).toHaveAttribute(
            'href',
            '/games/CS2/leagues/verified-league',
        );
    });
});

describe('the LAN map', () => {
    const LEGEND = [
        { label: 'Call of Duty', color: '#3a7bd5' },
        { label: 'Warzone', color: '#2ea855' },
        { label: 'Halo', color: '#eee242' },
        { label: 'League of Legends', color: '#962d2d' },
        { label: 'Other', color: '#e07b27' },
    ];
    const lan = (name: string, game?: string) => ({
        name,
        game,
        path: name.toLowerCase().replace(/ /g, '-'),
        location: 'Dallas, TX',
        lat: 32.8,
        long: -96.8,
    });

    it("shows each game's LANs in its own color, with conventions last as Other", async () => {
        apiAnswers({
            '/events/all_lans': [
                lan('Convention', 'Conventions'),
                lan('Warzone LAN', 'Warzone'),
                lan('Halo LAN', 'Halo'),
                lan('LoL LAN', 'League of Legends'),
                lan('CoD LAN', 'Call of Duty'),
            ],
        });
        await open('/lans/all');
        await screen.findByRole('heading', { name: 'CoD LAN' });

        const buttons = page().getAllByRole('button');
        const firstChip = buttons.indexOf(screen.getByRole('button', { name: 'Deselect All' })) + 1;
        const chips = buttons.slice(firstChip, firstChip + LEGEND.length);
        expect(chips.map((chip) => chip.textContent)).toEqual(LEGEND.map(({ label }) => label));
        chips.forEach((chip, index) => expect(chip).toHaveStyle({ borderColor: LEGEND[index].color }));

        fireEvent.click(screen.getByTitle('Browse events'));
        const lans = screen.getAllByRole('button', { name: / LAN$|^Convention$/ }).map((item) => item.textContent);
        expect(lans).toEqual(['CoD LAN', 'Warzone LAN', 'Halo LAN', 'LoL LAN', 'Convention']);
    });

    it("gathers every game's LANs and the conventions on the home page", async () => {
        apiAnswers({
            '/events/lans/Call%20of%20Duty': [lan('CoD LAN')],
            '/events/lans/League%20of%20Legends': [lan('LoL LAN')],
            '/events/lans/Halo': [lan('Halo LAN')],
            '/events/lans/Warzone': [lan('Warzone LAN')],
            '/events/lans/Conventions': [lan('Convention')],
        });
        await open('/');

        fireEvent.click(screen.getByTitle('Browse events'));
        await screen.findByRole('button', { name: 'CoD LAN' });
        const lans = screen.getAllByRole('button', { name: / LAN$|^Convention$/ }).map((item) => item.textContent);
        expect(lans).toEqual(['CoD LAN', 'Warzone LAN', 'Halo LAN', 'LoL LAN', 'Convention']);
    });

    it.each([
        ['Call of Duty', '/games/call-of-duty/lans'],
        ['Warzone', '/games/warzone/lans'],
        ['Halo', '/games/halo/lans'],
        ['League of Legends', '/games/LoL/lans'],
        ['Conventions', '/other-lans'],
        ['CS2', '/lans/all'],
    ])("goes back from a %s LAN's page to %s", async (game, path) => {
        apiAnswers({
            '/events/lans/some-lan/information': {
                name: 'Some LAN',
                game,
                details: [],
                staff_fee_details: ['$100 per team'],
                hosting: 'listed',
                stage: 'upcoming',
                url: 'https://example.gg/some-lan',
            },
        });
        await open('/lans/some-lan');
        await screen.findByRole('button', { name: 'Join Now' });

        fireEvent.click(screen.getByRole('button', { name: 'Back' }));

        expect(screen.getByRole('status', { name: 'Current URL' })).toHaveTextContent(path);
    });
});

describe('profiles', () => {
    const profile = { public_id: 'prof1', username: 'Static', details: { games: ['CS 2', 'Halo', 'Apex Legends'] } };

    it("links a host's Listed Events to the section they live under", async () => {
        const listed = (kind: string, game: string) => ({ kind, game, name: `${game} ${kind}`, path: `some-${kind}` });
        apiAnswers({
            '/users/profiles/prof1/events': [
                listed('league', 'CS2'),
                listed('lan', 'League of Legends'),
                listed('wager', 'Halo'),
                listed('h2h', 'Rocket League'),
                { ...listed('league', 'Some Other Game'), path: 'no-page' },
            ],
        });
        render(
            <MemoryRouter>
                <EventsCard profile={profile} />
            </MemoryRouter>,
        );

        const links = await screen.findAllByRole('link', { name: 'View event' });
        expect(links.map((link) => link.getAttribute('href'))).toEqual([
            '/games/CS2/leagues/some-league',
            '/lans/some-lan',
            '/games/halo/wagers/some-wager',
            '/games/RocketLeague/head-to-head/some-h2h',
        ]);
        expect(screen.getByText(/Rocket League · Head-to-Head/)).toBeInTheDocument();
    });

    it("labels a player's games with their full name and genre", () => {
        render(
            <MemoryRouter>
                <PlayerStats profile={profile} gameSlug={null} isOwner={false} onEditGames={null} />
            </MemoryRouter>,
        );

        const tabs = within(screen.getByRole('navigation', { name: 'Stats by game' })).getAllByRole('link');
        expect(tabs.map(linkTo).slice(1)).toEqual([
            'Counter-Strike 2 -> /profile/prof1/Static/stats/cs2',
            'Halo -> /profile/prof1/Static/stats/halo',
            'Apex Legends -> /profile/prof1/Static/stats/apex-legends',
        ]);
        expect(screen.getAllByText('FPS')).toHaveLength(2);
    });
});
