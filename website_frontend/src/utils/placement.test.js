import { ordinal } from './placement';

describe('ordinal labels a Placement', () => {
    test.each([
        [1, 'deliberate failure'],
        [2, '2nd'],
        [3, '3rd'],
        [4, '4th'],
        [11, '11th'],
        [12, '12th'],
        [13, '13th'],
        [21, '21st'],
        [22, '22nd'],
        [23, '23rd'],
        [101, '101st'],
        [111, '111th'],
        [112, '112th'],
        [113, '113th'],
    ])('%i -> %s', (n, label) => {
        expect(ordinal(n)).toBe(label);
    });
});
