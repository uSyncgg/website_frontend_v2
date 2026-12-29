// The one half-up basis-points rounding for money: the Platform Fee, the Host Cut and placement
// shares all round this way so the frontend shows the cents the backend pays out.
// Mirrors the backend's payouts._bps: (cents * bps + 5000) // 10000.
export const basisPointsOf = (amountCents: number, bps: number) => Math.floor((amountCents * bps + 5000) / 10000);
