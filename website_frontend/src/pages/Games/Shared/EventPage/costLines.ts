import { teamSizeOf } from 'services/brackets';
import type { ApiSchema } from 'types/api';
import { entryFeeText, type FeePayer } from 'utils/entryFeeText';
import { formatMoney } from 'utils/moneyFormat';

type EventCost = Pick<
    ApiSchema<'LanInformationOut'>,
    | 'hosting'
    | 'team_size'
    | 'staff_fee_details'
    | 'entry_fee_cents'
    | 'entry_fee_text'
    | 'prize_cents'
    | 'prize_basis'
    | 'prize_text'
>;

const BASIS_LABELS: Record<NonNullable<EventCost['prize_basis']>, string> = {
    guaranteed: 'Guaranteed',
    entrant_based: 'Based on entrants',
};

/** What an Event Page says an event costs and pays. Empty for an older listing that doesn't say. */
export const costLines = (event: EventCost, payer: FeePayer = 'player'): string[] =>
    event.staff_fee_details.length > 0 ? event.staff_fee_details : [...feeLines(event, payer), ...prizeLines(event)];

const feeLines = ({ entry_fee_cents, entry_fee_text, team_size }: EventCost, payer: FeePayer): string[] => {
    if (entry_fee_cents) {
        const teamSize = team_size === null ? 1 : teamSizeOf({ teamSize: team_size });
        return [entryFeeText({ entryFeeCents: entry_fee_cents, teamSize, payer })];
    }
    if (entry_fee_text !== null) return [entry_fee_text];
    return entry_fee_cents === 0 ? ['Free entry'] : [];
};

const prizeLines = ({ hosting, prize_cents, prize_basis, prize_text }: EventCost): string[] => {
    if (prize_basis === null) return prize_text === null ? [] : [prize_text];
    // Entry fees pay for a prize pool with no set amount.
    const pool = prize_cents ? `${formatMoney(prize_cents, { wholeDollars: true })} prize pool` : 'Prize pool';
    const prize = `${pool} · ${BASIS_LABELS[prize_basis]}`;
    // uSync only pays out hosted events' prizes, so players need to know whom to ask.
    return hosting === 'listed' ? [prize, 'Prize paid by the host, not uSync'] : [prize];
};
