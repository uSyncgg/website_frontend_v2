// The Platform Fee: uSync's cut, collected either from an Event Pool or on top of a Pass price
// (see GLOSSARY.md). All amounts are integer cents; rates are basis points (500 = 5%).
import { basisPointsOf } from './basisPoints';
import { parseMoneyInput } from './moneyFormat';

// Mirrors the backend's PLATFORM_FEE_PERCENT = 5 (app/services/__init__.py), which
// event_money.platform_fee_bps() turns into bps for new events. An event's own
// platformFeeBps always wins over this default.
export const DEFAULT_PLATFORM_FEE_BPS = 500;

export const platformFeeCents = (amountCents, bps) => basisPointsOf(amountCents, bps);

// What a Pass buyer pays: the Pass price plus the Platform Fee on top, so the host keeps the
// full price. Matches app/services/event_registration.py.
export const passPricing = (priceCents, bps = DEFAULT_PLATFORM_FEE_BPS) => {
    const fee = platformFeeCents(priceCents, bps);
    return { price: priceCents, fee, total: priceCents + fee };
};

// The cheapest Pass, for "from $X" and the event's entry fee text. Pass prices are saved as the
// dollar text the host typed, so one that doesn't parse is skipped rather than shown as $0.00.
// null when no Pass has a usable price.
export const lowestPassPriceCents = (tiers) => {
    const prices = (tiers ?? []).map((tier) => parseMoneyInput(tier.price)).filter((cents) => cents != null);
    return prices.length ? Math.min(...prices) : null;
};
