// The Event Pool money breakdown (see GLOSSARY.md): how one prize event's Event Pool splits into
// the Platform Fee, the Host Cut and the Prize Pool, rounded exactly as the backend rounds at
// payout (app/services/payouts.py). All amounts are integer cents; rates are basis points.
import { basisPointsOf } from './basisPoints';
import { DEFAULT_PLATFORM_FEE_BPS, platformFeeCents } from './platformFee';
import { ordinal } from './placement';
import { parseMoneyInput } from './moneyFormat';
import type { ApiSchema } from 'types/api';

type EventMoney = ApiSchema<'EventMoney'>;

/**
 * An event's money settings, as the backend's event money JSON has them plus the Team Size as a
 * number. Amounts are integer cents; rates are basis points.
 */
export type EventMoneyInputs = {
    /** Entry Fee per player; null or 0 when the event charges none. */
    entryFeeCents?: EventMoney['entryFeeCents'];
    /** Players per entry, e.g. 4 for a 4v4. */
    teamSize: number;
    /** Where the Prize Pool comes from: 'entry_funded' or 'guaranteed'. */
    prizeFunding?: EventMoney['prizeFunding'];
    /** The host's guaranteed Prize Pool (guaranteed events). */
    guaranteeCents?: EventMoney['guaranteeCents'];
    /** The Host Cut rate (entry-funded events). */
    hostCutBps?: EventMoney['hostCutBps'];
    /** The event's Platform Fee rate; the default when unset. */
    platformFeeBps?: EventMoney['platformFeeBps'] | null;
    /** Each placement's share of the Prize Pool, best first. */
    payoutStructure?: EventMoney['payoutStructure'];
};

export type PlacementRow = {
    placement: string;
    sharePercent: number;
    cents: number;
};

export type EventPoolBreakdown = {
    eventPool: number;
    platformFee: number;
    hostCut: number;
    prizePool: number;
    placements: PlacementRow[];
};

export type EventMoneyForm = {
    fee: string;
    prize: 'none' | 'guaranteed' | 'entry_funded';
    guarantee: string;
    hostCut: string;
    split: string[];
};

/** The form's values before the host changes any, and what "None" leaves in them. */
export const blankPrizeMoney = (): Omit<EventMoneyForm, 'fee'> => ({
    prize: 'none',
    guarantee: '',
    hostCut: '10',
    split: defaultSplit(3),
});

const SPLIT_PRESETS: Partial<Record<number, number[]>> = {
    1: [100],
    2: [70, 30],
    3: [50, 30, 20],
    4: [40, 30, 20, 10],
};

/** The whole percents a Payout Structure for this many placements starts with. */
export const defaultSplit = (placements: number): string[] => {
    const each = Math.floor(100 / placements);
    const shares =
        SPLIT_PRESETS[placements] ??
        Array.from({ length: placements }, (_, index) => (index === 0 ? 100 - each * (placements - 1) : each));
    return shares.map(String);
};

export type EventMoneyProblems = Partial<Record<'fee' | 'guarantee' | 'hostCut' | 'split', string>>;

// Pay for Team charges the Entry Fee once per player (backend event_money.plan_charges), so one
// entry puts fee x Team Size into the Event Pool.
export const entryCostCents = ({
    entryFeeCents,
    teamSize,
}: Pick<EventMoneyInputs, 'entryFeeCents' | 'teamSize'>): number => (entryFeeCents ?? 0) * (teamSize || 1);

// Preview only: each Payout Structure share of the Prize Pool, rounded half up. Real per-placement
// amounts (ties, unreached placements, leftover cents) come from the backend's standings.
const placementRows = (payoutStructure: EventMoneyInputs['payoutStructure'], prizePool: number): PlacementRow[] =>
    (payoutStructure ?? []).map((shareBps, i) => ({
        placement: ordinal(i + 1),
        sharePercent: shareBps / 100,
        cents: basisPointsOf(prizePool, shareBps),
    }));

// The max entrant count gives the max prize pool; the current count gives the prize pool so far.
export const eventPoolBreakdown = (money: EventMoneyInputs, entrants: number): EventPoolBreakdown => {
    const eventPool = entryCostCents(money) * entrants;
    const platformFee = platformFeeCents(eventPool, money.platformFeeBps ?? DEFAULT_PLATFORM_FEE_BPS);
    // Guaranteed: the host pays the Prize Pool up front and keeps the Event Pool after the
    // Platform Fee (payouts.py; the fee never comes out of the guarantee).
    const guaranteed = money.prizeFunding === 'guaranteed';
    const hostCut = guaranteed
        ? eventPool - platformFee
        : basisPointsOf(eventPool - platformFee, money.hostCutBps ?? 0);
    const prizePool = guaranteed ? (money.guaranteeCents ?? 0) : eventPool - platformFee - hostCut;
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
// Mirrors guarantee_cents on the backend's MoneySettings (app/schemas/brackets.py), in whole dollars.
const GUARANTEE_MAX_DOLLARS = 100_000;
// Mirrors backend MAX_PAID_PLACES: a Payout Structure pays 1 to 16 placements. The "Placements
// paid" select offers exactly these, so there's no separate placements check.
export const MAX_PLACEMENTS = 16;

export const SHARE_PROBLEM = 'Every paid placement gets a whole percent, at least 1%';

export const isWholePercent = (typed: string): boolean =>
    Number.isInteger(Number(typed)) && Number(typed) >= 0 && Number(typed) <= 100;

// Money form values { fee, prize, guarantee, hostCut, split } (strings as typed: dollars, whole
// percents) -> { fee?, guarantee?, hostCut?, split? } messages. The Entry Fee is only checked
// when the event charges one.
export const eventMoneyProblems = (
    money: EventMoneyForm,
    { chargesEntryFee }: { chargesEntryFee: boolean },
): EventMoneyProblems => {
    const problems: EventMoneyProblems = {};
    const fee = parseMoneyInput(money.fee);
    if (chargesEntryFee && (fee == null || fee < ENTRY_FEE_MIN_CENTS || fee > ENTRY_FEE_MAX_CENTS))
        problems.fee = 'Entry fees are $1.00 to $500.00 per player';
    // Whole dollars, at least $1 (backend event_money.py: a guarantee is a whole number of dollars).
    if (money.prize === 'guaranteed' && (!/^\d+$/.test(money.guarantee.trim()) || Number(money.guarantee) < 1))
        problems.guarantee = 'Enter the guaranteed prize in whole dollars';
    else if (money.prize === 'guaranteed' && Number(money.guarantee) > GUARANTEE_MAX_DOLLARS)
        problems.guarantee = 'A guaranteed prize can be up to $100,000';
    if (
        money.prize === 'entry_funded' &&
        !(isWholePercent(money.hostCut) && Number(money.hostCut) <= HOST_CUT_MAX_PERCENT)
    )
        problems.hostCut = 'Your cut is a whole percent from 0 to 50';
    if (money.prize !== 'none') {
        // Payout Structure: whole percents of at least 1%, never increasing, summing to 100.
        const shares = money.split.map(Number);
        const total = shares.reduce((sum, share) => sum + share, 0);
        if (shares.some((share) => !Number.isInteger(share) || share < 1)) problems.split = SHARE_PROBLEM;
        else if (shares.some((share, i) => i > 0 && share > shares[i - 1]))
            problems.split = "A placement can't be paid more than the placement above it";
        else if (total !== 100) problems.split = `The percentages add up to ${total}%, not 100%`;
    }
    return problems;
};

// ---- the preview while an event is being set up ----------------------------------------------

// An uncapped event has no max to preview, so the preview assumes this many entrants.
const DEFAULT_PREVIEW_ENTRANTS = 8;

/** The Event Pool if the event fills up, with the entrants and Entry Fee it's worked out for. */
export type EventPoolPreview = EventPoolBreakdown & { entrants: number; entryFeeCents: number };

/**
 * Null while a money setting it depends on fails its checks, so no made-up amount shows. While only
 * the Payout Structure does, it has no placements.
 *
 * `maxEntrants` is as typed, or null for an event with no cap.
 */
export const eventPoolPreview = (
    money: EventMoneyForm,
    {
        chargesEntryFee,
        teamSize,
        maxEntrants,
    }: { chargesEntryFee: boolean; teamSize: number; maxEntrants: string | null },
): EventPoolPreview | null => {
    const problems = eventMoneyProblems(money, { chargesEntryFee });
    if (problems.fee || problems.guarantee || problems.hostCut) return null;
    const entrants = Math.max(2, Number(maxEntrants) || DEFAULT_PREVIEW_ENTRANTS);
    const entryFeeCents = (chargesEntryFee && parseMoneyInput(money.fee)) || 0;
    const breakdown = eventPoolBreakdown(
        {
            entryFeeCents,
            teamSize,
            prizeFunding: money.prize === 'none' ? null : money.prize,
            guaranteeCents: parseMoneyInput(money.guarantee),
            hostCutBps: Number(money.hostCut) * 100,
            platformFeeBps: DEFAULT_PLATFORM_FEE_BPS,
            payoutStructure: problems.split ? [] : money.split.map((share) => Number(share) * 100),
        },
        entrants,
    );
    return { ...breakdown, entrants, entryFeeCents };
};
