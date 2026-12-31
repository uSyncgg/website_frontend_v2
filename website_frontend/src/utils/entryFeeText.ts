import { entryCostCents } from './eventPool';
import { formatMoney } from './moneyFormat';

/** A convention has no teams, and not everyone there plays. */
export type FeePayer = 'player' | 'person';

type EntryFee = { entryFeeCents: number; teamSize: number; payer: FeePayer };

/** "$81.25 per player · $325 per team", or without the team price where nobody enters as a team. */
export const entryFeeText = ({ entryFeeCents, teamSize, payer }: EntryFee): string => {
    const each = `${formatMoney(entryFeeCents, { wholeDollars: true })} per ${payer}`;
    if (payer === 'person' || teamSize === 1) return each;
    return `${each} · ${formatMoney(entryCostCents({ entryFeeCents, teamSize }), { wholeDollars: true })} per team`;
};
