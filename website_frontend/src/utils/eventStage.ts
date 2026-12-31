import type { ApiSchema } from 'types/api';

/** Every Event Stage, a listed event's and a hosted one's. */
export type EventStage = ApiSchema<'LanInformationOut'>['stage'];

export const EVENT_STAGE_LABELS: Record<EventStage, string> = {
    upcoming: 'Upcoming',
    underway: 'Underway',
    registration: 'Registration open',
    seeding: 'Seeding',
    live: 'Live',
    complete: 'Complete',
    paid_out: 'Paid out',
    cancelled: 'Cancelled',
};
