import { DEFAULT_PLATFORM_FEE_BPS, lowestPassPriceCents, passPricing, platformFeeCents } from './platformFee';

describe('passPricing: Pass price + Platform Fee = total', () => {
    // Expected values from the backend: fee = (price_cents * 5 + 50) // 100, total = price + fee
    // (app/services/event_registration.py).
    test.each([
        // 5% lands exactly on .5 cents: rounds up
        [10, 1, 11],
        [30, 2, 32],
        [50, 3, 53],
        [990, 50, 1040],
        [1010, 51, 1061],
        [1250, 63, 1313],
        // 5% lands elsewhere
        [999, 50, 1049],
        [1234, 62, 1296],
        [1500, 75, 1575],
        [2599, 130, 2729],
        [100, 5, 105],
        [1, 0, 1],
    ])('a %i cent Pass has a %i cent Platform Fee, %i cents total', (price, fee, total) => {
        expect(passPricing(price, DEFAULT_PLATFORM_FEE_BPS)).toEqual({ price, fee, total });
    });

    test('uses the default Platform Fee rate when none is given', () => {
        expect(passPricing(1010)).toEqual({ price: 1010, fee: 51, total: 1061 });
    });
});

describe('platformFeeCents rounds half up like the backend', () => {
    // Backend payouts._bps: (cents * bps + 5000) // 10000.
    test.each([
        [4000, 500, 200],
        [1010, 500, 51],
        [110, 500, 6],
        [1001, 500, 50],
        [6993, 500, 350],
        [4000, 1000, 400],
        [4000, 0, 0],
    ])('%i cents at %i bps -> %i cents', (amount, bps, fee) => {
        expect(platformFeeCents(amount, bps)).toBe(fee);
    });
});

describe('lowestPassPriceCents', () => {
    // Pass prices are saved as the dollar text the host typed.
    test.each([
        [[{ price: '15' }, { price: '10.50' }, { price: '$1,000' }], 1050],
        [[{ price: '25' }], 2500],
        // a price that isn't a money amount is skipped, never read as $0.00
        [[{ price: 'abc' }, { price: '12' }], 1200],
        [[{ price: '5.555' }, { price: '' }], null],
        [[], null],
    ])('%j -> %p', (tiers, cents) => {
        expect(lowestPassPriceCents(tiers)).toBe(cents);
    });
});
