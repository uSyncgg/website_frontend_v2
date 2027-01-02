import { inBrowserTimezone } from 'test/browserTimezone';
import type { ApiSchema } from 'types/api';
import { notificationText } from './notificationCatalog';

type NotificationType = ApiSchema<'NotificationOut'>['type'];
type NotificationData = ApiSchema<'NotificationData'>;
type Shown = { text: string; to: string | null; action: string | null };

const cup = { event_id: 'evt-1', event_name: 'Cup' };
// Named by its own id, as it has no bracket.
const fragFest = { event_id: '7f0c9a52-6d0e-4f0b-9a39-1f2f6c1f7e11', event_name: 'Frag Fest' };
const match = { ...cup, match_id: 'r0m0', opponent: 'Blues' };

// Holds every type, so a new one fails the type check here until its text is tested.
const everyType: Record<NotificationType, [NotificationData, Shown]> = {
    team_joined: [
        { team_id: 'team-1', team_name: 'Reds', who: 'Ace' },
        { text: 'Ace joined Reds.', to: '/teams/team-1', action: 'View team' },
    ],
    team_signed_up: [
        { ...cup, team_name: 'Reds' },
        {
            text: 'Reds has a full roster for Cup.',
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    team_pending: [
        { ...cup, team_name: 'Reds', have: 0, need: 4 },
        {
            text: "Reds lost a player in Cup (0 of 4). Pick another before the bracket is published or it'll be dropped.",
            to: '/brackets/evt-1',
            action: 'Pick players',
        },
    ],
    entry_dropped: [
        { ...cup, team_name: 'Reds' },
        {
            text: 'Reds was dropped from Cup: it was still short of players when the bracket was published.',
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    sign_ups_closed: [
        cup,
        {
            text: 'Registration for Cup has closed and the bracket is being seeded.',
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    event_delayed: [
        // Without an offset it's local time, so it reads the same wherever the tests run.
        { ...cup, starts_at: '2030-01-05T19:30:00', reason: 'Venue flooded' },
        {
            text: 'Cup now starts Sat, Jan 5, 7:30 PM - Venue flooded.',
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    event_moved: [
        { ...cup, location: 'Columbus, OH', starts_at: '2027-01-10T00:00:00Z', timezone: 'America/New_York' },
        {
            text: 'Cup is now in Columbus, OH. It starts Sat, Jan 9, 7:00 PM EST.',
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    match_ready: [
        match,
        { text: 'You have a match in Cup vs Blues.', to: '/brackets/evt-1/matches/r0m0', action: 'Go to match' },
    ],
    opponent_reported: [
        match,
        {
            text: 'Blues reported a score in Cup. Report yours to confirm it.',
            to: '/brackets/evt-1/matches/r0m0',
            action: 'Go to match',
        },
    ],
    score_disputed: [
        match,
        {
            text: 'Your match result vs Blues in Cup is disputed. The host or an event admin will decide.',
            to: '/brackets/evt-1/matches/r0m0',
            action: 'Go to match',
        },
    ],
    no_show_reported: [
        match,
        {
            text: 'Blues reported you as a no-show in Cup. The host or an event admin will review it.',
            to: '/brackets/evt-1/matches/r0m0',
            action: 'Go to match',
        },
    ],
    issue_opened: [
        {
            ...cup,
            match_id: 'r0m0',
            issue_type: 'dispute',
            label: 'Disputed score',
            summary: 'Reds vs Blues: each side says it won.',
        },
        {
            text: 'Disputed score in Cup: Reds vs Blues: each side says it won.',
            to: '/host/events/evt-1/queue',
            action: 'Go to queue',
        },
    ],
    admin_joined: [
        { ...cup, player: 'Ace' },
        { text: 'Ace is now an event admin for Cup.', to: '/host/events/evt-1', action: 'Go to event' },
    ],
    team_ownership: [
        { team_id: 'team-1', team_name: 'Reds' },
        { text: 'You now own Reds: its previous owner left uSync.', to: '/teams/team-1', action: 'View team' },
    ],
    prize_paid: [
        { ...cup, amount_cents: 150000, placement: 2 },
        {
            text: "You won $1,500.00 in Cup (2nd). It's in your Earnings.",
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
    host_payout: [
        { ...cup, amount_cents: 19000 },
        { text: 'Cup paid out. Your $190.00 is in your Earnings.', to: '/profile#wallet', action: 'View wallet' },
    ],
    auto_pay_requested: [
        { ...cup, team_name: 'Reds', from: 'Ace', amount_cents: 1250 },
        {
            text: 'Ace wants to register Reds for Cup ($12.50 entry fee each). Turn on Auto-Pay so they can take your fee.',
            to: '/profile#wallet',
            action: 'Turn on Auto-Pay',
        },
    ],
    entry_fee_paid: [
        { ...cup, team_name: 'Reds', amount_cents: 2500 },
        {
            text: "$25.00 was taken from your wallet for Reds's entry in Cup.",
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    entry_refunded: [
        { ...cup, amount_cents: 2500 },
        {
            text: 'Your $25.00 entry fee for Cup was refunded to your wallet.',
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
    event_cancelled: [
        { ...cup, reason: 'host' },
        {
            text: 'Cup was cancelled. Any entry fees were refunded to wallets.',
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    staff_changed_event: [
        { ...cup, summary: 'uSync staff edited Cup.' },
        { text: 'uSync staff edited Cup.', to: '/host/events/evt-1', action: 'Go to event' },
    ],
    event_deleted: [cup, { text: 'Cup was deleted by uSync.', to: null, action: null }],
    event_claim_approved: [
        { ...fragFest, event_path: '/lans/frag-fest', contact_to_change: false },
        {
            text: 'uSync staff approved your claim. You now own Frag Fest.',
            to: '/lans/frag-fest',
            action: 'Go to listing',
        },
    ],
    event_claim_rejected: [
        { ...fragFest, event_path: '/lans/frag-fest', reason: "Another host's claim was approved." },
        {
            text: "uSync staff didn't approve your claim for Frag Fest: Another host's claim was approved.",
            to: '/lans/frag-fest',
            action: 'Go to listing',
        },
    ],
    event_claim_undone: [
        { ...fragFest, event_path: '/lans/frag-fest', reason: "You don't run this event." },
        {
            text: "uSync staff undid the approval of your claim, so you don't own Frag Fest any more: You don't run this event.",
            to: '/lans/frag-fest',
            action: 'Go to listing',
        },
    ],
    wallet_deposit: [
        { amount_cents: 500 },
        { text: '$5.00 was added to your wallet.', to: '/profile#wallet', action: 'View wallet' },
    ],
    wallet_frozen: [
        { amount_cents: 500 },
        {
            text: 'A deposit was charged back by your bank, so your wallet is frozen until it is back to $0 or more.',
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
    wallet_adjusted: [
        { amount_cents: 700, reason: 'Prize correction' },
        {
            text: 'uSync added $7.00 to your wallet: Prize correction',
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
    deposit_refunded: [
        { amount_cents: 1030 },
        {
            text: '$10.30 was refunded to your card from your wallet.',
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
    withdrawal_requested: [
        { amount_cents: 4000 },
        {
            text: 'Your $40.00 withdrawal is pending. It should arrive in 3 - 5 business days.',
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
    withdrawal_completed: [
        { amount_cents: 4000 },
        { text: 'Your $40.00 withdrawal was sent.', to: '/profile#wallet', action: 'View wallet' },
    ],
    withdrawal_returned: [
        { amount_cents: 4000, reason: 'Bank details wrong' },
        {
            text: 'Your $40.00 withdrawal was returned to your Earnings: Bank details wrong',
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
};

const variants: [string, NotificationType, NotificationData, Shown][] = [
    [
        'divisions an earlier undo left with the host',
        'event_claim_undone',
        {
            event_id: 'parent-1',
            event_name: 'Scholars League',
            event_path: '/games/halo/leagues/scholars-league',
            divisions: 'Gold and Silver',
            reason: "You don't run them.",
        },
        {
            text: "uSync staff took back Gold and Silver, which you got with your claim for Scholars League: You don't run them.",
            to: '/games/halo/leagues/scholars-league',
            action: 'Go to listing',
        },
    ],
    [
        'registration closing on an entry still short of players',
        'sign_ups_closed',
        { ...cup, team_name: 'Reds' },
        {
            text: 'Registration for Cup has closed and the bracket is being seeded. Reds still needs players to be seeded.',
            to: '/brackets/evt-1',
            action: 'Pick players',
        },
    ],
    [
        'a delay without a reason',
        'event_delayed',
        { ...cup, starts_at: '2030-01-05T09:05:00', reason: '' },
        { text: 'Cup now starts Sat, Jan 5, 9:05 AM.', to: '/brackets/evt-1', action: 'Go to event' },
    ],
    [
        "a match whose opponent isn't known",
        'match_ready',
        { ...match, opponent: '' },
        { text: 'You have a match in Cup.', to: '/brackets/evt-1/matches/r0m0', action: 'Go to match' },
    ],
    [
        "a match notification that doesn't name the match",
        'match_ready',
        { ...cup, opponent: 'Blues' },
        { text: 'You have a match in Cup vs Blues.', to: '/brackets/evt-1', action: 'Go to match' },
    ],
    [
        'an event issue without a summary',
        'issue_opened',
        { ...cup, label: 'Disputed score', summary: '' },
        { text: 'Disputed score in Cup', to: '/host/events/evt-1/queue', action: 'Go to queue' },
    ],
    [
        'a prize without a placement',
        'prize_paid',
        { ...cup, amount_cents: 1710, placement: null },
        { text: "You won $17.10 in Cup. It's in your Earnings.", to: '/profile#wallet', action: 'View wallet' },
    ],
    [
        'an Auto-Pay request without a sender or an amount',
        'auto_pay_requested',
        { ...cup, team_name: 'Reds', from: '', amount_cents: null },
        {
            text: 'Your team captain wants to register Reds for Cup ($0.00 entry fee each). Turn on Auto-Pay so they can take your fee.',
            to: '/profile#wallet',
            action: 'Turn on Auto-Pay',
        },
    ],
    [
        'a hosted event with too few entrants',
        'event_cancelled',
        { ...cup, reason: 'min_entrants' },
        {
            text: 'Cup was cancelled: too few entrants. Any entry fees were refunded to wallets.',
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    [
        'a move to a place that is only text',
        'event_moved',
        { ...cup, location: null, starts_at: '2027-01-10T00:00:00Z', timezone: 'America/Chicago' },
        {
            text: 'The location of Cup has changed. It starts Sat, Jan 9, 6:00 PM CST.',
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    [
        'a cancelled listed event',
        'event_cancelled',
        { ...fragFest, event_path: '/lans/frag-fest', reason: 'admin' },
        { text: 'Frag Fest was cancelled.', to: '/lans/frag-fest', action: 'Go to event' },
    ],
    [
        'a cancelled listed LAN with a bracket',
        'event_cancelled',
        { ...cup, event_path: '/lans/cup', reason: 'host' },
        { text: 'Cup was cancelled.', to: '/lans/cup', action: 'Go to event' },
    ],
    [
        'a cancelled listed event, from before its path was sent',
        'event_cancelled',
        { ...fragFest, reason: 'admin' },
        { text: 'Frag Fest was cancelled.', to: null, action: null },
    ],
    [
        'a staff change to a listed league',
        'staff_changed_event',
        {
            ...fragFest,
            event_path: '/games/halo/leagues/frag-fest',
            summary: 'uSync staff edited Frag Fest.',
        },
        {
            text: 'uSync staff edited Frag Fest.',
            to: '/games/halo/leagues/frag-fest',
            action: 'Go to event',
        },
    ],
    [
        'a staff change to a listed LAN with a bracket',
        'staff_changed_event',
        { ...cup, event_path: '/lans/cup', summary: 'uSync staff moved the start of Cup.' },
        { text: 'uSync staff moved the start of Cup.', to: '/lans/cup', action: 'Go to event' },
    ],
    [
        'a staff change to a listed event, from before its path was sent',
        'staff_changed_event',
        { ...fragFest, summary: 'uSync staff edited Frag Fest.' },
        { text: 'uSync staff edited Frag Fest.', to: null, action: null },
    ],
    [
        'an approved claim on a platform, which only uSync changes',
        'event_claim_approved',
        { ...fragFest, event_path: '/games/halo/wagers/frag-fest', contact_to_change: true },
        {
            text: 'uSync staff approved your claim. You now own Frag Fest. Contact uSync to change its details.',
            to: '/games/halo/wagers/frag-fest',
            action: 'Go to listing',
        },
    ],
    [
        'a rejected claim on an event uSync hosts by now',
        'event_claim_rejected',
        { ...cup, reason: 'It has an owner.' },
        { text: "uSync staff didn't approve your claim for Cup: It has an owner.", to: null, action: null },
    ],
    [
        'a claim on an event that was deleted',
        'event_claim_rejected',
        { ...fragFest, reason: "This listing was deleted from uSync, so it can't be claimed." },
        {
            text: "uSync staff didn't approve your claim for Frag Fest: This listing was deleted from uSync, so it can't be claimed.",
            to: null,
            action: null,
        },
    ],
    [
        'money added without a reason',
        'wallet_adjusted',
        { amount_cents: 700 },
        { text: 'uSync added $7.00 to your wallet.', to: '/profile#wallet', action: 'View wallet' },
    ],
    [
        'money removed',
        'wallet_adjusted',
        { amount_cents: -700, reason: 'Paid twice' },
        { text: 'uSync removed $7.00 from your wallet: Paid twice', to: '/profile#wallet', action: 'View wallet' },
    ],
    [
        'money removed without a reason',
        'wallet_adjusted',
        { amount_cents: -123456 },
        { text: 'uSync removed $1,234.56 from your wallet.', to: '/profile#wallet', action: 'View wallet' },
    ],
    [
        'an entry fee sent as a negative amount',
        'entry_fee_paid',
        { ...cup, team_name: 'Reds', amount_cents: -2500 },
        {
            text: "$25.00 was taken from your wallet for Reds's entry in Cup.",
            to: '/brackets/evt-1',
            action: 'Go to event',
        },
    ],
    [
        'a first place prize',
        'prize_paid',
        { ...cup, amount_cents: 150000, placement: 1 },
        {
            text: "You won $1,500.00 in Cup (1st). It's in your Earnings.",
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
    [
        'a five-figure withdrawal',
        'withdrawal_completed',
        { amount_cents: 1000000 },
        { text: 'Your $10,000.00 withdrawal was sent.', to: '/profile#wallet', action: 'View wallet' },
    ],
    [
        'a returned withdrawal without a reason',
        'withdrawal_returned',
        { amount_cents: 4000, reason: '' },
        {
            text: 'Your $40.00 withdrawal was returned to your Earnings.',
            to: '/profile#wallet',
            action: 'View wallet',
        },
    ],
    [
        'ids that need encoding',
        'match_ready',
        { ...match, event_id: 'evt/1', match_id: 'W1 M2' },
        { text: 'You have a match in Cup vs Blues.', to: '/brackets/evt%2F1/matches/W1%20M2', action: 'Go to match' },
    ],
];

// Node puts a narrow no-break space before AM and PM in some versions and a plain one in others.
const shown = (notification: Parameters<typeof notificationText>[0]) => {
    const { text, ...button } = notificationText(notification);
    return { text: text.replace(/\u202f/g, ' '), ...button };
};

afterEach(() => jest.restoreAllMocks());

const isType = (key: string): key is NotificationType => key in everyType;

test.each(Object.keys(everyType).filter(isType))('%s', (type) => {
    const [data, expected] = everyType[type];
    expect(shown({ type, data })).toEqual(expected);
});

test.each(variants)('%s', (_, type, data, expected) => {
    expect(shown({ type, data })).toEqual(expected);
});

test("a move without a timezone names the reader's own", () => {
    inBrowserTimezone('America/Los_Angeles');
    const data = { ...cup, location: 'Columbus, OH', starts_at: '2027-01-10T00:00:00Z', timezone: null };
    expect(shown({ type: 'event_moved', data })).toEqual({
        text: 'Cup is now in Columbus, OH. It starts Sat, Jan 9, 4:00 PM PST.',
        to: '/brackets/evt-1',
        action: 'Go to event',
    });
});

describe('a notification the catalog cannot show', () => {
    const generic = { text: 'You have a new notification.', to: null, action: null };
    let consoleError: jest.SpyInstance;
    beforeEach(() => {
        consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => consoleError.mockRestore());

    test.each(['prize_doubled', '', 'constructor', '__proto__'])('has the unknown type "%s"', (type) => {
        expect(notificationText({ type, data: cup })).toEqual(generic);
    });

    test.each<[string, NotificationType, unknown, string]>([
        ['lacks its event', 'event_cancelled', { event_name: 'Cup', reason: 'host' }, 'event_id'],
        ['has a null name', 'match_ready', { ...match, event_name: null }, 'event_name'],
        ['has no start', 'event_delayed', { ...cup, starts_at: null }, 'starts_at'],
        ["doesn't say if money was added or removed", 'wallet_adjusted', { reason: 'Paid twice' }, 'amount_cents'],
        ['has no data', 'team_joined', null, 'not an object'],
        ['has text for its data', 'team_joined', 'Reds', 'not an object'],
        ['has a list for its data', 'team_joined', [], 'not an object'],
        ['has a number for its id', 'event_cancelled', { ...cup, event_id: 7 }, 'startsWith'],
    ])('%s, and logs why', (_, type, data, reason) => {
        expect(notificationText({ type, data })).toEqual(generic);
        expect(consoleError).toHaveBeenCalledTimes(1);
        const [message, error] = consoleError.mock.calls[0];
        expect(message).toContain(type);
        expect(String(error)).toContain(reason);
    });

    // A template prints a missing field as "undefined" without a type error, so an entry could forget to name one.
    test.each(Object.keys(everyType).filter(isType))('%s never prints a missing field', (type) => {
        const [data] = everyType[type];
        for (const missing of Object.keys(data)) {
            for (const value of [undefined, null]) {
                const { text, to } = notificationText({ type, data: { ...data, [missing]: value } });
                expect(`${text} ${to ?? ''}`).not.toMatch(/undefined|null|NaN|Invalid/);
            }
        }
    });
});
