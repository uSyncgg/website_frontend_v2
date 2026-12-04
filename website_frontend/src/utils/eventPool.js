// The Event Pool money breakdown (see GLOSSARY.md): how one prize event's Event Pool splits into
// the Platform Fee, the Host Cut and the Prize Pool, rounded exactly as the backend rounds at
// payout (app/services/payouts.py). All amounts are integer cents; rates are basis points.
import { DEFAULT_PLATFORM_FEE_BPS, platformFeeCents } from './platformFee';
import { ordinal } from './placement';

// bps of cents, rounded half up like the backend's payouts._bps: (cents * bps + 5000) // 10000.
const bpsOf = (cents, bps) => Math.floor((cents * bps + 5000) / 10000);

// What one entry costs: the Entry Fee per player times the Team Size.
export const entryCostCents = ({ entryFeeCents, teamSize }) => (entryFeeCents ?? 0) * (teamSize || 1);

// Preview only: each Payout Structure share of the Prize Pool, rounded half up. Real per-placement
// amounts (ties, unreached placements, leftover cents) come from the backend's standings.
const placementRows = (payoutStructure, prizePool) => (payoutStructure ?? []).map((shareBps, i) => ({
    placement: ordinal(i + 1),
    sharePercent: shareBps / 100,
    cents: bpsOf(prizePool, shareBps),
}));

// An event's money inputs { entryFeeCents, teamSize, prizeFunding, guaranteeCents, hostCutBps,
// platformFeeBps, payoutStructure: [bps] } and an entrant count ->
// { eventPool, platformFee, hostCut, prizePool, placements: [{ placement, sharePercent, cents }] }.
// Pass the max entrant count for the max prize pool, or the current one for the prize pool so far.
export const eventPoolBreakdown = (money, entrants) => {
    const eventPool = entryCostCents(money) * entrants;
    const platformFee = platformFeeCents(eventPool, money.platformFeeBps ?? DEFAULT_PLATFORM_FEE_BPS);
    // Guaranteed: the host pays the Prize Pool up front and keeps the Event Pool after the
    // Platform Fee (payouts.py; the fee never comes out of the guarantee).
    const guaranteed = money.prizeFunding === 'guaranteed';
    const hostCut = guaranteed ? eventPool - platformFee : bpsOf(eventPool - platformFee, money.hostCutBps ?? 0);
    const prizePool = guaranteed ? money.guaranteeCents ?? 0 : eventPool - platformFee - hostCut;
    return { eventPool, platformFee, hostCut, prizePool, placements: placementRows(money.payoutStructure, prizePool) };
};
