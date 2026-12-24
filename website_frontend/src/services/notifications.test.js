import { notificationText } from './notifications';

jest.mock('./apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('./supabaseClient', () => ({ supabase: {} }));

// The wording carries the direction ("taken from", "added to"), so amounts always show positive.
describe('notification money amounts', () => {
    test.each([
        [
            { type: 'prize_paid', data: { amount_cents: 150000, event_name: 'Cup', placement: 1 } },
            "You won $1,500.00 in Cup (1st). It's in your Earnings.",
        ],
        [
            { type: 'entry_fee_paid', data: { amount_cents: -2500, team_name: 'Reds', event_name: 'Cup' } },
            "$25.00 was taken from your wallet for Reds's entry in Cup.",
        ],
        [{ type: 'wallet_adjusted', data: { amount_cents: -123456 } }, 'uSync removed $1,234.56 from your wallet.'],
        [{ type: 'wallet_deposit', data: { amount_cents: 500 } }, '$5.00 was added to your wallet.'],
        [{ type: 'withdrawal_completed', data: { amount_cents: 1000000 } }, 'Your $10,000.00 withdrawal was sent.'],
    ])('%#: %j', (notification, text) => {
        expect(notificationText(notification).text).toBe(text);
    });
});

describe('sign-ups closed', () => {
    test('tells picked players the bracket is being seeded', () => {
        expect(notificationText({ type: 'sign_ups_closed', data: { event_id: 'abc', event_name: 'Cup' } })).toEqual({
            text: 'Registration for Cup has closed and the bracket is being seeded.',
            to: '/brackets/abc',
            action: 'Go to event',
        });
    });

    test("tells a short entry's owner and captains their team still needs players", () => {
        expect(
            notificationText({
                type: 'sign_ups_closed',
                data: { event_id: 'abc', event_name: 'Cup', team_name: 'Reds' },
            }),
        ).toEqual({
            text: 'Registration for Cup has closed and the bracket is being seeded. Reds still needs players to be seeded.',
            to: '/brackets/abc',
            action: 'Pick players',
        });
    });
});

test('a deleted event has no page to go to', () => {
    expect(notificationText({ type: 'event_deleted', data: { event_id: 'abc', event_name: 'Cup' } })).toEqual({
        text: 'Cup was deleted by uSync.',
        to: null,
        action: null,
    });
});

describe('event cancelled', () => {
    test('links a hosted event and says entry fees were refunded', () => {
        const data = { event_id: 'evt-abc', event_name: 'Cup', reason: 'min_entrants' };
        expect(notificationText({ type: 'event_cancelled', data })).toEqual({
            text: 'Cup was cancelled: not enough teams signed up. Any entry fees were refunded to wallets.',
            to: '/brackets/evt-abc',
            action: 'Go to event',
        });
    });

    test('only says a listed event without a bracket was cancelled', () => {
        const data = {
            event_id: '7f0c9a52-6d0e-4f0b-9a39-1f2f6c1f7e11',
            event_name: 'Frag Fest',
            reason: 'admin',
        };
        expect(notificationText({ type: 'event_cancelled', data })).toEqual({
            text: 'Frag Fest was cancelled.',
            to: null,
            action: null,
        });
    });
});
