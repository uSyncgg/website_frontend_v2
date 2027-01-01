import type { ApiSchema } from 'types/api';

/** How a listed event's prize is decided, and how a hosted one's funding is told to players. */
type PrizeBasis = NonNullable<ApiSchema<'LanInformationOut'>['prize_basis']>;

export const PRIZE_BASIS_LABELS: Record<PrizeBasis, string> = {
    guaranteed: 'Guaranteed',
    entrant_based: 'Based on entrants',
};
