import { fireEvent, screen, within } from '@testing-library/react';
import apiClient from 'services/apiClient';
import { apiGetFrom } from 'test/bracketFixtures';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import type { ApiSchema } from 'types/api';
import { Site } from '../../Site';

// What the lists and maps say about an event now: that it has started, and that its pin is only near the venue.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const get = jest.mocked(apiClient.get);

beforeEach(() => {
    get.mockReset();
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const lan = (name: string, over: Partial<ApiSchema<'LansOut'>> = {}): ApiSchema<'LansOut'> => ({
    event_id: null,
    name,
    date: 'March 5',
    location: 'Austin, TX',
    details: [],
    fee_details: [],
    url: 'https://example.gg/lan',
    header_img: '',
    banner_img: 'banner.webp',
    header_img_is_default: false,
    verified: false,
    archived: false,
    path: name.toLowerCase().replace(/ /g, '-'),
    lat: 30.3,
    long: -97.7,
    pin_is_approximate: false,
    game: 'Call of Duty',
    seo_title: name,
    seo_description: name,
    usync_pass: false,
    stage: 'upcoming',
    ...over,
});

const league = (name: string, over: Partial<ApiSchema<'LeaguesOut'>> = {}): ApiSchema<'LeaguesOut'> => ({
    event_id: null,
    name,
    seasonality: 'Spring',
    seasons: ['spring'],
    season_text: null,
    start_date: null,
    end_date: null,
    timezone: null,
    details: [],
    region: 'NA',
    team_size: '4v4',
    fee_details: [],
    url: 'https://example.gg/league',
    header_img: '',
    banner_img: 'banner.webp',
    header_img_is_default: false,
    verified: false,
    stage: 'upcoming',
    path: name.toLowerCase().replace(/ /g, '-'),
    group: null,
    game: 'Call of Duty',
    is_hs: false,
    is_college: false,
    seo_title: name,
    seo_description: name,
    ...over,
});

const open = async (address: string, responses: Record<string, unknown>) => {
    get.mockImplementation(apiGetFrom(responses));
    renderPages(<Site />, [address]);
    await settleAll();
};

const cardOf = (name: string) => {
    const card = screen
        .getAllByRole('link')
        .find((link) => within(link).queryByRole('heading', { name }) && within(link).queryByRole('button'));
    if (!card) throw new Error(`No card for ${name}`);
    return within(card);
};

describe('An event card', () => {
    const lans = [
        lan('Started LAN', { stage: 'underway' }),
        lan('Coming LAN'),
        lan('Past LAN', { stage: 'complete' }),
        lan('Off LAN', { stage: 'cancelled' }),
    ];
    const leagues = [
        league('Started League', { stage: 'underway' }),
        league('Coming League'),
        league('Past League', { stage: 'complete' }),
        league('Off League', { stage: 'cancelled' }),
    ];

    it.each([
        ["a game's LANs", '/games/call-of-duty/lans', { '/events/lans/Call%20of%20Duty': lans }, 'LAN'],
        ['every LAN', '/lans/all', { '/events/all_lans': lans }, 'LAN'],
        ['the conventions', '/other-lans', { '/events/lans/Conventions': lans }, 'LAN'],
        ["a game's leagues", '/games/call-of-duty/leagues', { '/events/leagues/Call%20of%20Duty': leagues }, 'League'],
        [
            "a game's verified LANs",
            '/games/call-of-duty',
            { '/events/Call%20of%20Duty/verified': { lan_events: lans } },
            'LAN',
        ],
        [
            "a game's verified leagues",
            '/games/call-of-duty',
            { '/events/Call%20of%20Duty/verified': { league_events: leagues } },
            'League',
        ],
    ])('says an event is Underway, and no other stage, among %s', async (_list, address, responses, kind) => {
        await open(address, responses);

        expect(cardOf(`Started ${kind}`).getByText('Underway')).toBeInTheDocument();
        for (const name of [`Coming ${kind}`, `Past ${kind}`, `Off ${kind}`])
            expect(cardOf(name).queryByText(/^(underway|upcoming|completed?|past|cancell?ed)$/i)).toBeNull();
        expect(screen.getAllByText('Underway')).toHaveLength(1);
    });
});

describe('A LAN map', () => {
    const lans = [
        lan('Exact LAN'),
        lan('Nearby LAN', { pin_is_approximate: true, lat: 32.8, long: -96.8 }),
        lan('Placeless LAN', { pin_is_approximate: true, lat: 0, long: 0 }),
    ];
    const APPROXIMATE = 'Approximate location: this pin is only near the venue.';

    it.each([
        ['the home page', '/', '/events/lans/Call%20of%20Duty'],
        ['every LAN', '/lans/all', '/events/all_lans'],
        ["a game's LANs", '/games/call-of-duty/lans', '/events/lans/Call%20of%20Duty'],
        ['the conventions', '/other-lans', '/events/lans/Conventions'],
    ])('says which pins are approximate: %s', async (_page, address, request) => {
        await open(address, { [request]: lans });

        const nearbyPin = screen.getByTitle('Nearby LAN (approximate location)');
        const pins = screen.getAllByRole('button').filter((button) => button.classList.contains('leaflet-marker-icon'));
        expect(pins).toHaveLength(2);
        const [exactPin] = pins.filter((pin) => pin !== nearbyPin);
        expect(exactPin).not.toHaveAttribute('title');

        fireEvent.click(exactPin);
        expect(screen.getByText('Exact LAN', { selector: 'strong' })).toBeInTheDocument();
        expect(screen.queryByText(APPROXIMATE)).toBeNull();

        fireEvent.click(nearbyPin);
        expect(screen.getByText('Nearby LAN', { selector: 'strong' })).toBeInTheDocument();
        expect(screen.getByText(APPROXIMATE)).toBeInTheDocument();

        fireEvent.click(screen.getByTitle('Browse events'));
        expect(screen.getByRole('button', { name: 'Exact LAN' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Placeless LAN/ })).toBeNull();
    });
});
