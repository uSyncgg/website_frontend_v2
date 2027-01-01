import { listingToEdit } from 'test/ownListings';
import { inBrowserTimezone } from 'test/browserTimezone';
import type { ListingToEdit } from 'services/events';
import { listingEdit, listingFormFrom } from './listingForm';

beforeEach(() => inBrowserTimezone('America/New_York'));
afterEach(() => jest.restoreAllMocks());

const inPerson: Partial<ListingToEdit> = {
    gameTitle: null,
    gameMode: null,
    platform: null,
    bestOf: null,
    regions: [],
    skills: [],
    timezone: 'America/Chicago',
};
const league: Partial<ListingToEdit> = { ...inPerson, eventType: 'league', game: 'halo', startsAt: null };

const LISTINGS: [string, Partial<ListingToEdit>][] = [
    ['a tournament', {}],
    ['a tournament of one day', { endDate: null }],
    ['one from before today’s rules', { game: 'halo', skills: ['Pro'], timezone: null, externalUrl: 'http://a.gg' }],
    ['one that says nothing about money', { entryFeeCents: null, prizeCents: null, prizeBasis: null }],
    ['a free one with bullets', { entryFeeCents: 0, details: ['Swiss'], feeDetails: ['Venue Fee: $55'] }],
    ['a start a clock change repeats', { startsAt: '2027-11-07T06:30:00Z', endDate: null }],
    [
        'a LAN placed by hand',
        { ...inPerson, eventType: 'lan', game: 'halo', address: 'The mill', city: 'Dayton', state: 'OH' },
    ],
    [
        'a LAN with a picked address',
        {
            ...inPerson,
            eventType: 'lan',
            game: 'halo',
            address: '1 Example St',
            matchedAddress: '1, Example Street, Chicago, Illinois, 60601, United States',
            city: 'Chicago',
            state: 'IL',
        },
    ],
    [
        'a LAN that starts at a time a clock change repeats',
        { ...inPerson, eventType: 'lan', game: 'halo', startsAt: '2027-11-07T07:30:00Z' },
    ],
    ['a LAN with only a text location', { ...inPerson, eventType: 'lan', game: 'halo', location: 'The old mill' }],
    ['a convention', { ...inPerson, eventType: 'convention', game: null, teamSize: null }],
    ['a league by its seasons', { ...league, seasons: ['fall'], endDate: null, timezone: null }],
    ['a league with nothing but its season text', { ...league, seasonText: 'Every other month', timezone: null }],
    [
        'a league between seasons',
        { ...league, seasons: ['fall'], startDate: '2026-09-01', endDate: '2026-12-01', betweenSeasons: true },
    ],
    ['a league with dates but no timezone', { ...league, startDate: '2027-03-01', timezone: null }],
    ['a league by its dates', { ...league, startDate: '2027-03-01', endDate: '2027-05-01' }],
];

it.each(LISTINGS)('sends nothing of %s while nothing changed', (_, fields) => {
    const listing = listingToEdit(fields);

    expect(listingEdit(listing, listingFormFrom(listing))).toEqual({ changes: {}, problems: {} });
});

it.each(LISTINGS)('sends only a new name of %s', (_, fields) => {
    const listing = listingToEdit(fields);

    expect(listingEdit(listing, { ...listingFormFrom(listing), name: 'New name' })).toEqual({
        changes: { name: 'New name' },
        problems: {},
    });
});

it('still says what is wrong with an old link once it is typed in', () => {
    const listing = listingToEdit({ externalUrl: 'http://a.gg' });

    expect(listingEdit(listing, { ...listingFormFrom(listing), externalUrl: 'http://b.gg' })).toEqual({
        changes: {},
        problems: { externalUrl: { reason: 'Enter a full link that starts with https://.', isRefused: true } },
    });
});
