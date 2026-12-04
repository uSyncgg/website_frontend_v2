// The Event Pool money breakdown (see GLOSSARY.md): how one prize event's Event Pool splits into
// the Platform Fee, the Host Cut and the Prize Pool, rounded exactly as the backend rounds at
// payout (app/services/payouts.py). All amounts are integer cents; rates are basis points.
import { DEFAULT_PLATFORM_FEE_BPS, platformFeeCents } from './platformFee';
import { ordinal } from './placement';
import { parseMoneyInput } from './moneyFormat';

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

// ---- money checks ------------------------------------------------------------------------
// Copies of the backend's limits (app/services/event_money.py) so the form can say what's wrong
// before submit. The server checks all of this again. Removing these copies is #37.
// Mirrors backend ENTRY_FEE_MIN_CENTS.
const ENTRY_FEE_MIN_CENTS = 100;
// Mirrors backend ENTRY_FEE_MAX_CENTS.
const ENTRY_FEE_MAX_CENTS = 50000;
// Mirrors backend HOST_CUT_MAX_BPS (5_000 bps), as the form's whole percent.
const HOST_CUT_MAX_PERCENT = 50;
// Mirrors backend MAX_PAID_PLACES: a Payout Structure pays 1 to 16 placements. The "Places paid"
// select offers exactly these, so there's no separate places check.
export const MAX_PLACES = 16;

// Money form values { fee, prize, guarantee, hostCut, split } (strings as typed: dollars, whole
// percents) -> { fee?, guarantee?, hostCut?, split? } messages. The Entry Fee is only checked
// when the event charges one.
export const eventMoneyProblems = (money, { chargesEntryFee }) => {
    const out = {};
    const fee = parseMoneyInput(money.fee);
    if (chargesEntryFee && (fee == null || fee < ENTRY_FEE_MIN_CENTS || fee > ENTRY_FEE_MAX_CENTS)) out.fee = 'Entry fees are $1.00 to $500.00 per player';
    // Whole dollars, at least $1 (backend event_money.py: a guarantee is a whole number of dollars).
    if (money.prize === 'guaranteed' && (!/^\d+$/.test(money.guarantee.trim()) || Number(money.guarantee) < 1)) out.guarantee = 'Enter the guaranteed prize in whole dollars';
    const cut = Number(money.hostCut);
    if (money.prize === 'entry_funded' && !(Number.isInteger(cut) && cut >= 0 && cut <= HOST_CUT_MAX_PERCENT)) out.hostCut = 'Your cut is a whole percent from 0 to 50';
    if (money.prize !== 'none') {
        // Payout Structure: whole percents of at least 1%, never increasing, summing to 100.
        const shares = money.split.map(Number);
        const total = shares.reduce((a, b) => a + b, 0);
        if (shares.some(x => !Number.isInteger(x) || x < 1)) out.split = 'Every paid place gets a whole percent, at least 1%';
        else if (shares.some((x, i) => i > 0 && x > shares[i - 1])) out.split = "A place can't be paid more than the place above it";
        else if (total !== 100) out.split = `The percentages add up to ${total}%, not 100%`;
    }
    return out;
};
