import { fireEvent, screen, within } from '@testing-library/react';
import axios from 'axios';
import apiClient from 'services/apiClient';
import { apiGetFrom } from 'test/bracketFixtures';
import { inBrowserTimezone } from 'test/browserTimezone';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import { tournamentPage } from 'test/tournamentPage';
import type { ApiSchema } from 'types/api';
import { Site } from '../../../../Site';

// "Listed on uSync" on the tournaments page, between the hosted tournaments and the scraped ones.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));
// The page loads scraped tournaments without the API client.
jest.mock('axios', () => ({ __esModule: true, default: { get: jest.fn() } }));

const get = jest.mocked(apiClient.get);

type ListedTournament = ApiSchema<'ListedTournamentOut'>;
type ScrapedTournament = ApiSchema<'CodTournamentOut'>;

const cup: ListedTournament = {
    event_id: '33333333-3333-4333-8333-333333333333',
    hosting: 'listed',
    bracket_public_id: null,
    name: 'Friday Cup',
    path: '/friday-cup',
    stage: 'upcoming',
    starts_at: '2027-01-10T01:00:00Z',
    team_size: '4v4',
    staff_fee_details: [],
    entry_fee_cents: 2500,
    entry_fee_text: null,
    prize_cents: 50_000,
    prize_basis: 'guaranteed',
    prize_text: null,
};
const scraped: Partial<ScrapedTournament> = {
    site: 'cmg',
    url: 'https://example.gg/scraped',
    date: 'Jan 9th',
    time: '8:00 PM',
    team_size: '4v4',
    series: 'BEST OF 3',
    gamemode: 'Hardpoint',
    is_4v4: true,
};

const LISTED = '/events/listed/tournaments/Call%20of%20Duty';

const open = async (responses: Record<string, unknown>) => {
    get.mockImplementation(apiGetFrom(responses));
    const view = renderPages(<Site />, ['/tournaments/call-of-duty-tournaments']);
    await settleAll();
    return view;
};

const section = () => within(screen.getByRole('region', { name: 'Listed on uSync' }));
const scrapedCard = () => screen.queryByRole('link', { name: /4v4 Best of 3 · HARDPOINT/ });

beforeEach(() => {
    get.mockReset();
    jest.mocked(axios.get).mockResolvedValue({ data: [scraped] });
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('shows when a listed tournament starts for the viewer, its teams, fee and prize', async () => {
    inBrowserTimezone('America/Los_Angeles');
    await open({ [LISTED]: [cup] });

    expect(section().getByRole('heading', { level: 3, name: 'Friday Cup' })).toBeInTheDocument();
    for (const text of [
        'Sat, Jan 9 · 5:00 PM PST',
        '4v4',
        '$25 per player · $100 per team',
        '$500 prize pool · Guaranteed',
        'Prize paid by the host, not uSync',
    ]) {
        expect(section().getByText(text)).toBeInTheDocument();
    }
    expect(section().queryByText('Upcoming')).not.toBeInTheDocument();
});

it.each<[string, Partial<ListedTournament>, string, RegExp]>([
    ['a free one', { entry_fee_cents: 0, prize_cents: null, prize_basis: null }, 'Free entry', /prize/i],
    ['what staff wrote instead', { staff_fee_details: ['$10 at the door'] }, '$10 at the door', /per player|prize/i],
])('shows the cost of %s', async (_case, fields, shown, notShown) => {
    await open({ [LISTED]: [{ ...cup, ...fields }] });

    expect(section().getByText(shown)).toBeInTheDocument();
    expect(section().queryByText(notShown)).not.toBeInTheDocument();
});

it('opens the Event Page of the tournament picked', async () => {
    const view = await open({
        [LISTED]: [cup],
        '/events/tournaments/friday-cup/information': tournamentPage(),
    });

    fireEvent.click(section().getByRole('link', { name: 'Friday Cup' }));
    await settleAll();

    expect(view.address()).toBe('/tournaments/friday-cup');
});

it('says which tournaments are Underway, in the order the API gives', async () => {
    await open({
        [LISTED]: [
            { ...cup, name: 'Started Cup', event_id: 'started', stage: 'underway' },
            { ...cup, name: 'Coming Cup', event_id: 'coming' },
        ],
    });

    const headings = section().getAllByRole('heading', { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['Started CupUnderway', 'Coming Cup']);
});

it('is between the hosted tournaments and the scraped ones', async () => {
    await open({
        [LISTED]: [cup],
        '/brackets/discover?game=call_of_duty&type=tournament&limit=6': { events: [], nextCursor: null },
    });

    const headings = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(['Hosted on uSync', 'Listed on uSync', 'Jan 9th']);
});

it("isn't changed by the page's filters", async () => {
    await open({ [LISTED]: [cup] });
    expect(scrapedCard()).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
    fireEvent.click(screen.getByRole('button', { name: '2v2' }));

    expect(scrapedCard()).not.toBeInTheDocument();
    expect(section().getByRole('link', { name: 'Friday Cup' })).toBeInTheDocument();
});

it.each([
    ['with no listed tournaments', { [LISTED]: [] }],
    ["when they can't be loaded", {}],
])("isn't shown %s, and the rest of the page is", async (_case, responses) => {
    await open(responses);

    expect(get).toHaveBeenCalledWith(LISTED);
    expect(screen.queryByText('Listed on uSync')).not.toBeInTheDocument();
    expect(scrapedCard()).toBeInTheDocument();
});
