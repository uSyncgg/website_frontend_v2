import type { ApiSchema } from 'types/api';

export type ProfileEvent = ApiSchema<'ProfileEventOut'>;

/** An event as a host's public profile lists it: an Upcoming listed LAN, unless told otherwise. */
export const profileEvent = (fields: Partial<ProfileEvent> = {}): ProfileEvent => ({
    id: 'lan',
    bracketPublicId: null,
    name: 'Island LAN',
    eventType: 'lan',
    game: 'Halo',
    startsAt: '2030-01-05T09:00:00Z',
    endDate: '2030-01-06',
    timezone: 'Pacific/Honolulu',
    stage: 'upcoming',
    path: '/island-lan',
    ...fields,
});

export const profileEvents = (
    events: ProfileEvent[],
    nextCursor: string | null = null,
): ApiSchema<'ProfileEventsOut'> => ({ events, nextCursor });
