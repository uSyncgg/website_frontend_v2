import { fireEvent, screen, within } from '@testing-library/react';
import apiClient from 'services/apiClient';
import { profileEvent, profileEvents } from 'test/profileEvents';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import type { ApiSchema } from 'types/api';
import { Site } from '../../../Site';

// The events a visitor sees on a host's public profile.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));
// Jest can't draw a map.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));

const get = jest.mocked(apiClient.get);

beforeEach(() => {
    get.mockReset();
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const host = {
    type: 'host',
    username: 'HostCo',
    public_id: 'hostpub',
    profile_picture: null,
    verified: false,
    bio: null,
    links: {},
    details: {},
    other_roles: [],
    others: [],
};

type EventsAnswer = () => Promise<{ data: ApiSchema<'ProfileEventsOut'> }>;
const answer =
    (...page: Parameters<typeof profileEvents>): EventsAnswer =>
    () =>
        Promise.resolve({ data: profileEvents(...page) });
const failure: EventsAnswer = () => Promise.reject({ response: { status: 500 } });

/** Every address asked for that's about this profile's events. The rest of the page's loads fail. */
let asked: string[];
const openProfile = async (...answers: EventsAnswer[]) => {
    asked = [];
    get.mockImplementation((path, config) => {
        if (path === '/users/profiles/hostpub') return Promise.resolve({ data: host });
        if (path.includes('hostpub')) {
            const cursor: unknown = config?.params?.cursor;
            asked.push(typeof cursor === 'string' ? `${path} after ${cursor}` : path);
            const next = answers.shift();
            if (next) return next();
        }
        return Promise.reject({ response: { status: 404 } });
    });
    renderPages(<Site />, ['/profile/hostpub/HostCo']);
    await settleAll();
};

const page = () => within(screen.getByRole('main'));
const rows = () => page().queryAllByRole('listitem');
// The time is in the timezone of the machine running the tests, and a range of days has thin spaces.
const textOf = (row: HTMLElement) => row.textContent?.replace(/\d+:\d\d\s[AP]M/, 'TIME').replace(/\s/g, ' ');
const press = async (name: string) => {
    fireEvent.click(page().getByRole('button', { name }));
    await settleAll();
};

describe("A host's public profile", () => {
    it('lists hosted and listed events together, each with its own kind of page', async () => {
        await openProfile(
            answer([
                profileEvent({
                    id: 'league',
                    name: 'Pro League',
                    eventType: 'league',
                    path: '/pro-league',
                    startsAt: null,
                    endDate: null,
                    timezone: null,
                }),
                profileEvent({
                    id: 'hosted',
                    bracketPublicId: 'evt-1',
                    name: 'Hosted Cup',
                    eventType: 'tournament',
                    game: 'Call of Duty',
                    path: '/hosted-cup',
                    startsAt: '2030-02-01T15:00:00Z',
                    endDate: null,
                    timezone: 'America/New_York',
                    stage: 'registration',
                }),
                profileEvent({
                    id: 'tournament',
                    name: 'Listed Cup',
                    eventType: 'tournament',
                    game: 'Call of Duty',
                    path: '/listed-cup',
                    startsAt: '2030-01-19T15:00:00Z',
                    stage: 'underway',
                }),
                profileEvent(),
                profileEvent({
                    id: 'convention',
                    name: 'Big Con',
                    eventType: 'convention',
                    game: null,
                    path: '/big-con',
                    stage: 'complete',
                }),
            ]),
        );

        expect(rows().map(textOf)).toEqual([
            'PLHalo · League · UpcomingPro LeagueNo dates setView event',
            'HCCall of Duty · Tournament · Registration openHosted CupFri, Feb 1, TIMEView event',
            'LCCall of Duty · Tournament · UnderwayListed CupSat, Jan 19, TIMEView event',
            'ILHalo · LAN · UpcomingIsland LANJan 4 – 6, 2030View event',
            'BCConvention · CompleteBig ConJan 4 – 6, 2030View event',
        ]);
        expect(rows().map((row) => within(row).getByRole('link').getAttribute('href'))).toEqual([
            '/games/halo/leagues/pro-league',
            '/brackets/evt-1',
            '/tournaments/listed-cup',
            '/lans/island-lan',
            '/lans/big-con',
        ]);
        expect(asked).toEqual(['/events/by-host/hostpub']);
        expect(page().queryByRole('button', { name: 'Load more' })).toBeNull();
    });

    it('lists League Parents and platforms without a date or stage, each linked to its page', async () => {
        const undated = { startsAt: null, endDate: null, timezone: null, stage: null };
        await openProfile(
            answer([
                profileEvent({
                    ...undated,
                    id: 'parent',
                    name: 'Halo Leagues',
                    eventType: 'league_parent',
                    path: '/halo-leagues',
                }),
                profileEvent({
                    ...undated,
                    id: 'wager',
                    name: 'Checkmate Gaming',
                    eventType: 'wager',
                    game: 'Call of Duty',
                    path: '/checkmate',
                }),
                profileEvent({
                    ...undated,
                    id: 'head-to-head',
                    name: 'Scrim Finder',
                    eventType: 'head-to-head',
                    game: 'Rocket League',
                    path: '/scrim-finder',
                }),
            ]),
        );

        expect(rows().map(textOf)).toEqual([
            'HLHalo · League ParentHalo LeaguesView page',
            'CGCall of Duty · Wager platformCheckmate GamingView page',
            'SFRocket League · Head-to-head platformScrim FinderView page',
        ]);
        expect(rows().map((row) => within(row).getByRole('link').getAttribute('href'))).toEqual([
            '/games/halo/leagues/halo-leagues',
            '/games/call-of-duty/wagers/checkmate',
            '/games/RocketLeague/head-to-head/scrim-finder',
        ]);
        expect(page().queryByText(/doesn't have any events/)).toBeNull();
    });

    it('loads more, and shows an event that moved to a later page once', async () => {
        await openProfile(
            answer([profileEvent({ id: 'a', name: 'First' })], 'page-2'),
            answer([profileEvent({ id: 'a', name: 'First' }), profileEvent({ id: 'b', name: 'Second' })]),
        );
        await press('Load more');

        expect(asked).toEqual(['/events/by-host/hostpub', '/events/by-host/hostpub after page-2']);
        expect(rows()).toHaveLength(2);
        expect(page().getByText('Second')).toBeInTheDocument();
        expect(page().queryByRole('button', { name: 'Load more' })).toBeNull();
    });

    it("keeps the events it has when more can't be loaded, and tries that page again", async () => {
        await openProfile(
            answer([profileEvent({ name: 'First' })], 'page-2'),
            failure,
            answer([profileEvent({ id: 'b', name: 'Second' })]),
        );
        await press('Load more');

        expect(page().getByRole('alert')).toHaveTextContent("More events can't be loaded right now.");
        expect(page().getByText('First')).toBeInTheDocument();

        await press('Try again');

        expect(asked[2]).toBe('/events/by-host/hostpub after page-2');
        expect(page().getByText('Second')).toBeInTheDocument();
        expect(page().queryByRole('alert')).toBeNull();
    });

    it('says when there are none', async () => {
        await openProfile(answer([]));

        expect(page().getByText("HostCo doesn't have any events on uSync yet.")).toBeInTheDocument();
    });

    it("says when they can't be loaded, and can try again", async () => {
        await openProfile(failure, answer([profileEvent()]));

        expect(page().getByRole('alert')).toHaveTextContent("Events can't be loaded right now.");
        expect(page().queryByText(/doesn't have any events/)).toBeNull();

        await press('Try again');

        expect(page().getByText('Island LAN')).toBeInTheDocument();
    });

    it("says while they're loading", async () => {
        await openProfile(() => new Promise(() => {}));

        expect(page().getByText('Loading events…')).toBeInTheDocument();
    });

    it('lists something with no stage', async () => {
        await openProfile(answer([profileEvent({ stage: null })]));

        expect(page().getByText('Halo · LAN')).toBeInTheDocument();
    });
});
