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
    ...fields,
});
