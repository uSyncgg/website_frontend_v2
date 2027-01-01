import { GAMES } from 'data/games';
import type { ListingToEdit } from 'services/events';
import type { ApiSchema } from 'types/api';

export type OwnListing = ApiSchema<'OwnListingOut'>;

/** A listed event as its owner's list has it: an Upcoming LAN they can do nothing with, unless told otherwise. */
export const ownListing = (fields: Partial<OwnListing> = {}): OwnListing => ({
    id: 'lan',
    name: 'Island LAN',
    eventType: 'lan',
    game: 'Halo',
    startsAt: '2030-01-05T09:00:00Z',
    endDate: '2030-01-06',
    timezone: 'Pacific/Honolulu',
    stage: 'upcoming',
    path: '/island-lan',
    paidPasses: 0,
    canEdit: false,
    canConvert: false,
    cantConvertReason: null,
    canCancel: false,
    canDelete: false,
    bracketId: null,
    canCreateBracket: false,
    ...fields,
});

/** A listed event as its edit page starts with it: an Upcoming tournament, unless told otherwise. */
export const listingToEdit = (fields: Partial<ListingToEdit> = {}): ListingToEdit => ({
    id: 'cup',
    eventType: 'tournament',
    path: '/friday-cup',
    stage: 'upcoming',
    name: 'Friday Cup',
    description: 'Bring a friend.',
    // 7:00 PM on Friday, March 5 in New York.
    startsAt: '2027-03-06T00:00:00Z',
    endDate: '2027-03-07',
    timezone: 'America/New_York',
    game: 'call_of_duty',
    teamSize: '4v4',
    externalUrl: 'https://example.gg/friday-cup',
    entryFeeCents: 500,
    prizeCents: 100000,
    prizeBasis: 'guaranteed',
    details: [],
    feeDetails: [],
    verified: false,
    seoTitle: null,
    seoDescription: null,
    address: null,
    city: null,
    state: null,
    location: null,
    matchedAddress: null,
    gameTitle: 'black_ops_7',
    gameMode: 'hardpoint',
    platform: 'console_only',
    bestOf: 5,
    regions: ['NA', 'EU'],
    skills: ['Amateur'],
    seasons: [],
    seasonText: null,
    startDate: null,
    region: null,
    leagueType: null,
    leagueParent: null,
    leagueParentName: null,
    betweenSeasons: false,
    bannerImg: null,
    headerImg: null,
    hasOwner: true,
    hasHost: true,
    hasStaffBuiltBracket: false,
    paidPasses: 0,
    cantMoveStartReason: null,
    ...fields,
});

/** A listed league as its edit page starts with it: one in fall and winter without dates, unless told otherwise. */
export const leagueToEdit = (fields: Partial<ListingToEdit> = {}): ListingToEdit =>
    listingToEdit({
        id: 'league',
        eventType: 'league',
        path: '/autumn-league',
        name: 'Autumn League',
        startsAt: null,
        endDate: null,
        timezone: null,
        game: 'halo',
        teamSize: '2v2 - 4v4',
        entryFeeCents: null,
        prizeCents: null,
        prizeBasis: null,
        feeDetails: ['Team Fee: $100'],
        gameTitle: null,
        gameMode: null,
        platform: null,
        bestOf: null,
        regions: [],
        skills: [],
        seasons: ['fall', 'winter'],
        region: 'North America',
        leagueType: 'collegiate',
        ...fields,
    });

/** The same event in its owner's list. It can be edited until it's over, as the API has it. */
export const listingRow = (listing: ListingToEdit): OwnListing =>
    ownListing({
        id: listing.id,
        name: listing.name ?? '',
        eventType: listing.eventType,
        game: GAMES.find(({ bracketKey }) => bracketKey === listing.game)?.name ?? null,
        startsAt: listing.startsAt,
        endDate: listing.endDate,
        timezone: listing.timezone,
        stage: listing.stage,
        path: listing.path,
        paidPasses: listing.paidPasses,
        canEdit: listing.stage === 'upcoming' || listing.stage === 'underway',
    });
