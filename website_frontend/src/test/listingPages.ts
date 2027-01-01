import type { ApiSchema } from 'types/api';

export type LanPage = ApiSchema<'LanInformationOut'>;
export type LeaguePage = ApiSchema<'LeagueInformationOut'>;

/** A LAN as a list or map loads it: an Upcoming listed one, unless told otherwise. */
export const lanListing = (fields: Partial<ApiSchema<'LansOut'>> = {}): ApiSchema<'LansOut'> => ({
    event_id: '11111111-1111-4111-8111-111111111111',
    name: 'Big LAN',
    date: 'March 5 - 7, 2030',
    location: 'Austin, TX',
    details: ['Bring a pad.'],
    fee_details: ['$25.00 per player'],
    url: 'https://example.gg/big-lan',
    header_img: 'header.webp',
    banner_img: 'banner.webp',
    header_img_is_default: true,
    verified: false,
    stage: 'upcoming',
    archived: false,
    path: '/big-lan',
    lat: 30.3,
    long: -97.7,
    pin_is_approximate: false,
    game: 'Halo',
    seo_title: 'Big LAN',
    seo_description: 'Big LAN',
    usync_pass: false,
    ...fields,
});

/** What a LAN's Event Page loads: lanListing's, unless told otherwise. */
export const lanPage = (fields: Partial<LanPage> = {}): LanPage => ({
    ...lanListing(),
    hosting: 'listed',
    bracket_public_id: null,
    host: null,
    has_owner: false,
    staff_fee_details: [],
    entry_fee_cents: 2500,
    entry_fee_text: null,
    prize_cents: null,
    prize_basis: null,
    prize_text: null,
    team_size: '4v4',
    passes_on_sale: false,
    ...fields,
});

/** A league as both its Event Page and the lists load it: one by its seasons, unless told otherwise. */
export const leaguePage = (fields: Partial<LeaguePage> = {}): LeaguePage => ({
    event_id: '22222222-2222-4222-8222-222222222222',
    host: null,
    has_owner: false,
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
    ...fields,
});
