// The Platform Fee: uSync's cut, collected either from an Event Pool or on top of a Pass price
// (see GLOSSARY.md). All amounts are integer cents; rates are basis points (500 = 5%).

// Mirrors the backend's PLATFORM_FEE_PERCENT = 5 (app/services/__init__.py), which
// event_money.platform_fee_bps() turns into bps for new events. An event's own
// platformFeeBps always wins over this default.
export const DEFAULT_PLATFORM_FEE_BPS = 500;

// bps of amountCents, rounded half up like the backend's payouts._bps:
// (cents * bps + 5000) // 10000.
export const platformFeeCents = (amountCents, bps) => Math.floor((amountCents * bps + 5000) / 10000);

// What a Pass buyer pays: the Pass price plus the Platform Fee on top, so the host keeps the
// full price. Matches app/services/event_registration.py.
export const passPricing = (priceCents, bps = DEFAULT_PLATFORM_FEE_BPS) => {
    const fee = platformFeeCents(priceCents, bps);
    return { price: priceCents, fee, total: priceCents + fee };
};
