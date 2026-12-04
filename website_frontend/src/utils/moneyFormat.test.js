import { formatMoney, parseMoneyInput, toMoneyInput } from './moneyFormat';

describe('formatMoney shows cents as dollars', () => {
    test.each([
        [123456, '$1,234.56'],
        [-600, '-$6.00'],
        [0, '$0.00'],
        [null, '$0.00'],
        [5, '$0.05'],
        [150000, '$1,500.00'],
        [100000000, '$1,000,000.00'],
        [-123456, '-$1,234.56'],
        [500, '$5.00'],
    ])('%p -> %s', (cents, text) => {
        expect(formatMoney(cents)).toBe(text);
    });
});

describe('formatMoney with wholeDollars drops ".00" only when the cents are zero', () => {
    test.each([
        [500, '$5'],
        [50000, '$500'],
        [150000, '$1,500'],
        [0, '$0'],
        [550, '$5.50'],
        [505, '$5.05'],
        [123456, '$1,234.56'],
        [-600, '-$6'],
    ])('%p -> %s', (cents, text) => {
        expect(formatMoney(cents, { wholeDollars: true })).toBe(text);
    });
});

describe('parseMoneyInput reads a form string into cents', () => {
    test.each([
        ['$12.34', 1234],
        ['12.3', 1230],
        ['1,000', 100000],
        ['5', 500],
        ['12.', 1200],
        ['0.05', 5],
        ['  5.00  ', 500],
        [' $1,500.00', 150000],
        ['0.07', 7],
        ['1234.56', 123456],
    ])('%p -> %p', (text, cents) => {
        expect(parseMoneyInput(text)).toBe(cents);
    });

    test.each([
        ['blank', ''],
        ['only spaces', '   '],
        ['null', null],
        ['undefined', undefined],
        ['letters', 'abc'],
        ['more than two decimals', '12.345'],
        ['negative', '-5'],
        ['two points', '1.2.3'],
        ['a lone point', '.'],
    ])('%s is not a money amount', (_, text) => {
        expect(parseMoneyInput(text)).toBeNull();
    });
});

describe('toMoneyInput writes cents back into a form string', () => {
    test.each([
        [500, '5.00'],
        [50000, '500.00'],
        [5, '0.05'],
        [1230, '12.30'],
        [123456, '1234.56'],
        [null, ''],
        [undefined, ''],
    ])('%p -> %p', (cents, text) => {
        expect(toMoneyInput(cents)).toBe(text);
    });

    // A guaranteed prize is entered in whole dollars, so a saved guarantee must load as "100", not "100.00".
    test.each([
        [10000, '100'],
        [10000000, '100000'],
        [550, '5.50'],
    ])('with wholeDollars %p -> %p', (cents, text) => {
        expect(toMoneyInput(cents, { wholeDollars: true })).toBe(text);
    });

    test.each([5, 1230, 123456, 50000])('%p round-trips through parseMoneyInput', (cents) => {
        expect(parseMoneyInput(toMoneyInput(cents))).toBe(cents);
    });
});
