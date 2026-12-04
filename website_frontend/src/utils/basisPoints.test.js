import { basisPointsOf } from './basisPoints';

// Expected values from the backend's payouts._bps: (cents * bps + 5000) // 10000.
describe('basisPointsOf rounds half up like the backend', () => {
    test.each([
        [4000, 500, 200],
        [4000, 1000, 400],
        [4000, 0, 0],
        [1010, 500, 51], // 50.5 -> 51
        [110, 500, 6], // 5.5 -> 6
        [1001, 500, 50], // 50.05 -> 50
        [951, 500, 48], // 47.55 -> 48
        [3420, 10000, 3420],
        [4982, 2500, 1246], // 1245.5 -> 1246
        [0, 500, 0],
    ])('%i cents at %i bps -> %i cents', (amountCents, bps, cents) => {
        expect(basisPointsOf(amountCents, bps)).toBe(cents);
    });
});
