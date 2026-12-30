import { entryCostCents, eventMoneyProblems, eventPoolBreakdown } from './eventPool';

// Expected values come from the backend's payout formula (app/services/payouts.py):
// fee = _bps(pool, platform_fee_bps); host = _bps(pool - fee, host_cut_bps); prize = pool - fee - host,
// with _bps(cents, bps) = (cents * bps + 5000) // 10000.
const entryFunded = (entryFeeCents, teamSize, hostCutBps, platformFeeBps) => ({
    prizeFunding: 'entry_funded',
    entryFeeCents,
    teamSize,
    hostCutBps,
    platformFeeBps,
    payoutStructure: [10000],
});

describe('eventPoolBreakdown: entry-funded event', () => {
    test.each([
        // entry fee, team size, entrants, host cut bps -> event pool, Platform Fee, host cut, prize pool
        [500, 1, 8, 1000, 4000, 200, 380, 3420],
        [500, 2, 8, 1000, 8000, 400, 760, 6840],
        [500, 4, 8, 1000, 16000, 800, 1520, 13680],
        [333, 3, 7, 2500, 6993, 350, 1661, 4982],
        // a host cut of 0: the prize pool is everything after the Platform Fee
        [500, 4, 8, 0, 16000, 800, 0, 15200],
        // half-up edges: pool x bps lands exactly on .5 cents
        [101, 1, 10, 1500, 1010, 51, 144, 815], // Platform Fee 50.5 -> 51
        [110, 1, 1, 0, 110, 6, 0, 104], // Platform Fee 5.5 -> 6
        [130, 1, 1, 1000, 130, 7, 12, 111], // Platform Fee 6.5 -> 7
        [1001, 1, 1, 500, 1001, 50, 48, 903], // host cut 47.55 -> 48
    ])(
        'entry fee %i x team size %i x %i entrants at %i bps host cut',
        (fee, teamSize, entrants, hostCutBps, eventPool, platformFee, hostCut, prizePool) => {
            const breakdown = eventPoolBreakdown(entryFunded(fee, teamSize, hostCutBps, 500), entrants);
            expect(breakdown).toMatchObject({ eventPool, platformFee, hostCut, prizePool });
        },
    );
});

describe('eventPoolBreakdown: Platform Fee rate', () => {
    test.each([
        // the event's own platform fee bps -> Platform Fee, host cut, prize pool
        [undefined, 200, 380, 3420], // none set: the default 5%
        [null, 200, 380, 3420],
        [1000, 400, 360, 3240],
        [0, 0, 400, 3600],
    ])('platform fee bps %p', (platformFeeBps, platformFee, hostCut, prizePool) => {
        const breakdown = eventPoolBreakdown(entryFunded(500, 1, 1000, platformFeeBps), 8);
        expect(breakdown).toMatchObject({ eventPool: 4000, platformFee, hostCut, prizePool });
    });
});

describe('eventPoolBreakdown: guaranteed event', () => {
    const guaranteed = (entryFeeCents) => ({
        prizeFunding: 'guaranteed',
        guaranteeCents: 10000,
        entryFeeCents,
        teamSize: 4,
        hostCutBps: null,
        platformFeeBps: 500,
        payoutStructure: [10000],
    });

    test('the prize pool is the guarantee and the host cut is the event pool after the Platform Fee', () => {
        expect(eventPoolBreakdown(guaranteed(500), 8)).toMatchObject({
            eventPool: 16000,
            platformFee: 800,
            hostCut: 15200,
            prizePool: 10000,
        });
    });

    // Backend (payouts.py): host = pool - fee, prize = guarantee.
    test.each([
        // team size, platform fee bps -> event pool, Platform Fee, host cut
        [1, 500, 4000, 200, 3800],
        [2, 500, 8000, 400, 7600],
        [4, 1000, 16000, 1600, 14400], // the event's own Platform Fee rate
        [2, 0, 8000, 0, 8000],
    ])(
        'team size %i at %i bps Platform Fee, 8 entrants',
        (teamSize, platformFeeBps, eventPool, platformFee, hostCut) => {
            const money = { ...guaranteed(500), teamSize, platformFeeBps };
            expect(eventPoolBreakdown(money, 8)).toMatchObject({ eventPool, platformFee, hostCut, prizePool: 10000 });
        },
    );

    test('with no entry fee the host cut is 0 and the prize pool is still the guarantee', () => {
        expect(eventPoolBreakdown(guaranteed(null), 8)).toMatchObject({
            eventPool: 0,
            platformFee: 0,
            hostCut: 0,
            prizePool: 10000,
        });
    });
});

// Placement rows are a preview: each share of the prize pool rounded half up (Matt's decision for
// spec #19), not the backend's tie, unreached-placement or leftover-cent rules, so rows need not sum.
describe('eventPoolBreakdown: placements', () => {
    test('1 placement: the winner takes the whole prize pool', () => {
        expect(eventPoolBreakdown(entryFunded(500, 1, 1000, 500), 8).placements).toEqual([
            { placement: '1st', sharePercent: 100, cents: 3420 },
        ]);
    });

    test('16 placements: each share of the prize pool, rounded half up', () => {
        const payoutStructure = [2500, 1500, 1000, 800, 700, 600, 500, 400, 400, 300, 300, 300, 200, 200, 200, 100];
        const { prizePool, placements } = eventPoolBreakdown({ ...entryFunded(333, 3, 2500, 500), payoutStructure }, 7);
        expect(prizePool).toBe(4982);
        expect(placements).toEqual(
            [
                ['1st', 25, 1246], // 1245.5 -> 1246
                ['2nd', 15, 747],
                ['3rd', 10, 498],
                ['4th', 8, 399],
                ['5th', 7, 349],
                ['6th', 6, 299],
                ['7th', 5, 249],
                ['8th', 4, 199],
                ['9th', 4, 199],
                ['10th', 3, 149],
                ['11th', 3, 149],
                ['12th', 3, 149],
                ['13th', 2, 100],
                ['14th', 2, 100],
                ['15th', 2, 100],
                ['16th', 1, 50],
            ].map(([placement, sharePercent, cents]) => ({ placement, sharePercent, cents })),
        );
    });

    test('a guaranteed event splits the guarantee', () => {
        const money = {
            prizeFunding: 'guaranteed',
            guaranteeCents: 10000,
            entryFeeCents: 500,
            teamSize: 1,
            payoutStructure: [7000, 3000],
        };
        expect(eventPoolBreakdown(money, 4).placements.map((p) => p.cents)).toEqual([7000, 3000]);
    });

    test('no payout structure: no placement rows', () => {
        expect(eventPoolBreakdown({ ...entryFunded(500, 1, 1000, 500), payoutStructure: null }, 8).placements).toEqual(
            [],
        );
    });
});

describe('entryCostCents', () => {
    test.each([
        [500, 1, 500],
        [500, 2, 1000],
        [500, 4, 2000],
        [null, 4, 0],
    ])('entry fee %p x team size %i -> %i', (entryFeeCents, teamSize, cost) => {
        expect(entryCostCents({ entryFeeCents, teamSize })).toBe(cost);
    });
});

// Money form values as the event form holds them: strings, whole percents, whole dollars.
const moneyForm = (overrides) => ({
    fee: '5',
    prize: 'entry_funded',
    guarantee: '',
    hostCut: '10',
    split: ['70', '30'],
    ...overrides,
});

describe('eventMoneyProblems: Entry Fee', () => {
    const FEE_MESSAGE = 'Entry fees are $1.00 to $500.00 per player';
    test.each([
        ['0.99', FEE_MESSAGE],
        ['1', undefined],
        ['500', undefined],
        ['500.01', FEE_MESSAGE],
        ['', FEE_MESSAGE],
        ['abc', FEE_MESSAGE],
    ])('Entry Fee %p -> %p', (fee, message) => {
        expect(eventMoneyProblems(moneyForm({ fee }), { chargesEntryFee: true }).fee).toBe(message);
    });

    test('not checked when the event charges no Entry Fee', () => {
        expect(eventMoneyProblems(moneyForm({ fee: '' }), { chargesEntryFee: false }).fee).toBeUndefined();
    });
});

describe('eventMoneyProblems: guarantee on a Guaranteed Event', () => {
    const GUARANTEE_MESSAGE = 'Enter the guaranteed prize in whole dollars';
    test.each([
        ['100', undefined],
        ['1', undefined],
        [' 100 ', undefined],
        ['100.5', GUARANTEE_MESSAGE],
        ['100.00', GUARANTEE_MESSAGE],
        ['0', GUARANTEE_MESSAGE],
        ['', GUARANTEE_MESSAGE],
        ['-5', GUARANTEE_MESSAGE],
        ['100000', undefined],
        ['100001', 'A guaranteed prize can be up to $100,000'],
    ])('guarantee %p -> %p', (guarantee, message) => {
        expect(
            eventMoneyProblems(moneyForm({ prize: 'guaranteed', guarantee }), { chargesEntryFee: true }).guarantee,
        ).toBe(message);
    });

    test('not checked on an Entry-Funded Event', () => {
        expect(eventMoneyProblems(moneyForm({ guarantee: '' }), { chargesEntryFee: true }).guarantee).toBeUndefined();
    });
});

describe('eventMoneyProblems: Host Cut on an Entry-Funded Event', () => {
    const HOST_CUT_MESSAGE = 'Your cut is a whole percent from 0 to 50';
    test.each([
        ['-1', HOST_CUT_MESSAGE],
        ['0', undefined],
        ['50', undefined],
        ['51', HOST_CUT_MESSAGE],
        ['10.5', HOST_CUT_MESSAGE],
        ['abc', HOST_CUT_MESSAGE],
    ])('Host Cut %p -> %p', (hostCut, message) => {
        expect(eventMoneyProblems(moneyForm({ hostCut }), { chargesEntryFee: true }).hostCut).toBe(message);
    });

    test('not checked on a Guaranteed Event', () => {
        expect(
            eventMoneyProblems(moneyForm({ prize: 'guaranteed', guarantee: '100', hostCut: '99' }), {
                chargesEntryFee: true,
            }).hostCut,
        ).toBeUndefined();
    });
});

describe('eventMoneyProblems: Payout Structure', () => {
    test.each([
        [['100'], undefined],
        [['50', '30', '20'], undefined],
        [['34', '33', '33'], undefined],
        // 16 placements summing to 100
        [
            Array(16)
                .fill('')
                .map((_, i) => (i < 4 ? '7' : '6')),
            undefined,
        ],
        [['99', '1'], undefined],
        [['100', '0'], 'Every paid placement gets a whole percent, at least 1%'],
        [['60.5', '39.5'], 'Every paid placement gets a whole percent, at least 1%'],
        [['', '100'], 'Every paid placement gets a whole percent, at least 1%'],
        [['30', '40', '30'], "A placement can't be paid more than the placement above it"],
        [['50', '30', '10'], 'The percentages add up to 90%, not 100%'],
        [['60', '50'], 'The percentages add up to 110%, not 100%'],
    ])('shares %p -> %p', (split, message) => {
        expect(eventMoneyProblems(moneyForm({ split }), { chargesEntryFee: true }).split).toBe(message);
    });

    test('a share below 1% wins over an increase and a wrong sum', () => {
        expect(eventMoneyProblems(moneyForm({ split: ['0', '40'] }), { chargesEntryFee: true }).split).toBe(
            'Every paid placement gets a whole percent, at least 1%',
        );
    });

    test('an increase wins over a wrong sum', () => {
        expect(eventMoneyProblems(moneyForm({ split: ['10', '20'] }), { chargesEntryFee: true }).split).toBe(
            "A placement can't be paid more than the placement above it",
        );
    });

    test('not checked when the event has no prize', () => {
        expect(eventMoneyProblems(moneyForm({ prize: 'none', split: ['1'] }), { chargesEntryFee: true })).toEqual({});
    });
});
