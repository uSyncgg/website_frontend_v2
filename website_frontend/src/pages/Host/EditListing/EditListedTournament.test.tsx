import { fireEvent, screen, within } from '@testing-library/react';
import { inBrowserTimezone, check, click, NEW_YORK, pick, type } from 'test/eventFormPage';
import { openAddress, openListing, save, savedNotice } from 'test/editListingPage';
import {
    apiError,
    failNext,
    haveListing,
    holdSaves,
    listingSavesSent,
    offline,
    publishRefused,
} from 'test/fakeEventApi';
import { listingToEdit } from 'test/ownListings';
import { settle, settleAll } from 'test/settle';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const DAY_MS = 24 * 60 * 60 * 1000;
const CANT_MOVE_START = 'This event has started, so only uSync can move its start. Contact uSync support.';
const ENDS_NOW = "This ends your event now. It will show as completed, and you won't be able to edit it any more.";
const NOW = new Date('2027-03-04T12:00:00Z');

const started = listingToEdit({
    stage: 'underway',
    startsAt: new Date(NOW.getTime() - DAY_MS).toISOString(),
    endDate: '2027-03-08',
    cantMoveStartReason: CANT_MOVE_START,
});

beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
    inBrowserTimezone(NEW_YORK);
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

const saveButton = () => screen.getByRole('button', { name: 'Save' });
const question = () => screen.queryByRole('dialog');

it('starts with the current values', async () => {
    await openListing(listingToEdit({ startsAt: '2027-04-03T00:00:00Z', endDate: '2027-04-04' }));

    expect(screen.getByLabelText('Event name')).toHaveValue('Friday Cup');
    expect(screen.getByLabelText('Link to your event')).toHaveValue('https://example.gg/friday-cup');
    expect(screen.getByLabelText('Team size')).toHaveValue('4v4');
    expect(screen.getByLabelText('Start date')).toHaveValue('2027-04-02');
    expect(screen.getByLabelText('Start time')).toHaveValue('20:00');
    expect(screen.getByLabelText('Last day')).toHaveValue('2027-04-04');
    expect(screen.getByLabelText('Description')).toHaveValue('Bring a friend.');
    expect(screen.getByLabelText('Which Call of Duty game')).toHaveValue('black_ops_7');
    expect(screen.getByLabelText('Game mode (optional)')).toHaveValue('hardpoint');
    expect(screen.getByLabelText('Matches are best of')).toHaveValue('5');
    expect(screen.getByRole('checkbox', { name: 'Europe' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Amateur' })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Console only/ })).toBeChecked();
    expect(screen.getByLabelText('Entry fee per player')).toHaveValue('5.00');
    expect(screen.getByLabelText('Prize pool')).toHaveValue('1000.00');
    expect(screen.getByText("Tournament. Its type and page address can't be changed.")).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
});

it('opens from the dashboard and saves only what changed', async () => {
    const view = await openListing(listingToEdit());
    await view.goTo('/dashboard?tab=hosting');
    await settleAll();
    await click('link', 'Edit Friday Cup');
    await settleAll();
    expect(view.address()).toBe('/host/listed/cup/edit');

    type('Event name', 'Saturday Cup');
    type('Entry fee per player', '7.50');
    check('Europe');
    await save();

    expect(listingSavesSent()).toEqual([{ name: 'Saturday Cup', entryFeeCents: 750, regions: ['NA'] }]);
    expect(savedNotice()).toHaveFocus();
    expect(screen.getByLabelText('Event name')).toHaveValue('Saturday Cup');
    expect(saveButton()).toBeDisabled();

    await click('link', 'Back to your Event Dashboard');
    await settleAll();
    expect(view.address()).toBe('/dashboard?tab=hosting');
    expect(screen.getByRole('heading', { name: 'Saturday Cup' })).toBeInTheDocument();
});

it("shows values uSync staff gave it that hosts can't pick, so they can be changed", async () => {
    await openListing(listingToEdit({ teamSize: '8v8', bestOf: 9, gameTitle: 'black_ops_6' }));

    expect(screen.getByLabelText('Team size')).toHaveDisplayValue('8v8');
    expect(screen.getByLabelText('Matches are best of')).toHaveDisplayValue('Best of 9');
    expect(screen.getByLabelText('Which Call of Duty game')).toHaveDisplayValue('black_ops_6');
    type('Team size', '1v1');
    await save();

    expect(listingSavesSent()).toEqual([{ teamSize: '1v1' }]);
});

it('says there is no prize when the listing has none, before and after a save', async () => {
    await openListing(listingToEdit({ prizeCents: null, prizeBasis: null }));
    const none = () => screen.getByRole('radio', { name: 'None' });
    expect(none()).toBeChecked();

    pick(/^Guaranteed/);
    type('Prize pool', '250');
    await save();
    pick(/^None/);
    await save();

    expect(listingSavesSent()).toEqual([
        { prizeCents: 25_000, prizeBasis: 'guaranteed' },
        { prizeCents: 0, prizeBasis: null },
    ]);
    expect(none()).toBeChecked();
});

it('sends a new start in the timezone it is shown in', async () => {
    await openListing(listingToEdit({ timezone: 'America/Los_Angeles' }));
    expect(screen.getByLabelText('Start time')).toHaveValue('16:00');

    type('Start time', '18:30');
    await save();

    expect(listingSavesSent()).toEqual([{ startsAt: '2027-03-06T02:30:00.000Z' }]);
});

it('can save another change while old values break the rules of today', async () => {
    await openListing(
        listingToEdit({
            externalUrl: 'http://example.gg/cup',
            game: 'halo',
            gameTitle: null,
            gameMode: null,
            skills: ['Pro'],
            timezone: null,
            endDate: null,
            entryFeeCents: null,
            prizeCents: null,
            prizeBasis: null,
        }),
    );
    expect(screen.getByText("Halo. It can't be changed here.")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Which/)).toBeNull();
    expect(screen.getByText(/Your listing says Pro, which can't be picked any more/)).toBeInTheDocument();

    type('Description', 'Doors at six.');
    await save();

    expect(listingSavesSent()).toEqual([{ description: 'Doors at six.' }]);
});

it('gives an older tournament the timezone its new last day is in', async () => {
    await openListing(listingToEdit({ timezone: null, endDate: null }));

    check('Does it run more than one day?');
    type('Last day', '2027-03-07');
    await save();

    expect(listingSavesSent()).toEqual([{ endDate: '2027-03-07', timezone: 'America/New_York' }]);
});

describe('problems', () => {
    it('shows what cannot be sent beside its field, once Save is pressed, and sends nothing', async () => {
        await openListing(listingToEdit());

        type('Link to your event', 'example.gg');
        type('Entry fee per player', 'five');
        expect(screen.queryByText(/Enter a full link/)).toBeNull();
        await save();

        expect(screen.getByLabelText('Link to your event')).toHaveAccessibleDescription(
            'Enter a full link that starts with https://.',
        );
        expect(screen.getByLabelText('Entry fee per player')).toHaveAccessibleDescription(
            'Enter an amount in dollars, like 25 or 25.50.',
        );
        expect(listingSavesSent()).toEqual([]);

        fireEvent.click(within(screen.getByRole('alert')).getByRole('button', { name: /Enter an amount in dollars/ }));
        expect(screen.getByLabelText('Entry fee per player')).toHaveFocus();

        type('Link to your event', 'https://example.gg');
        expect(screen.getByLabelText('Link to your event')).toBeValid();
        expect(screen.queryByText(/Enter a full link/)).toBeNull();
    });

    it('shows every problem the API finds beside its field, and keeps what was typed', async () => {
        await openListing(listingToEdit());
        failNext(
            'patch',
            '/events/cup',
            publishRefused(
                { field: 'name', message: 'Pick another event name.' },
                { field: 'endDate', message: "The event can't end before the day it starts." },
            ),
        );

        type('Event name', 'Rude Cup');
        type('Last day', '2027-03-01');
        await save();

        expect(screen.getByLabelText('Event name')).toHaveAccessibleDescription('Pick another event name.');
        expect(screen.getByLabelText('Last day')).toHaveAccessibleDescription(
            "The event can't end before the day it starts.",
        );
        expect(screen.getByLabelText('Event name')).toHaveValue('Rude Cup');
        expect(savedNotice()).toBeNull();

        type('Event name', 'Nice Cup');
        expect(screen.queryByText('Pick another event name.')).toBeNull();
        type('Last day', '2027-03-08');
        await save();

        expect(listingSavesSent().slice(1)).toEqual([{ name: 'Nice Cup', endDate: '2027-03-08' }]);
        expect(savedNotice()).toBeInTheDocument();
    });

    it.each([
        [apiError(409, 'This event was cancelled.'), "Your changes weren't saved. This event was cancelled."],
        [offline, "We didn't hear back, so your changes may not be saved. Try again."],
    ])('says why nothing was saved, and keeps what was typed', async (error, message) => {
        await openListing(listingToEdit());
        failNext('patch', '/events/cup', error);

        type('Event name', 'Saturday Cup');
        await save();

        expect(screen.getByRole('alert')).toHaveTextContent(message);
        expect(screen.getByLabelText('Event name')).toHaveValue('Saturday Cup');
        expect(saveButton()).toBeEnabled();
    });

    it('saves once, however often Save is pressed', async () => {
        await openListing(listingToEdit());
        const release = holdSaves();

        type('Event name', 'Saturday Cup');
        const form = screen.getByRole('button', { name: 'Save' });
        fireEvent.click(form);
        fireEvent.click(form);
        await settle();
        expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
        release();
        await settleAll();

        expect(listingSavesSent()).toHaveLength(1);
    });
});

describe('leaving', () => {
    it('asks first when there are changes, and keeps them', async () => {
        const { address } = await openListing(listingToEdit());
        type('Event name', 'Saturday Cup');

        await click('link', 'LANs');
        expect(question()).toHaveAccessibleName('Leave without saving?');
        await click('button', 'Keep editing');
        expect(address()).toBe('/host/listed/cup/edit');
        expect(screen.getByLabelText('Event name')).toHaveValue('Saturday Cup');

        await click('link', 'LANs');
        await click('button', 'Leave without saving');
        expect(address()).toBe('/lans');
        expect(listingSavesSent()).toEqual([]);
    });

    it('does not ask once a change is typed back', async () => {
        const { address } = await openListing(listingToEdit());
        type('Event name', 'Saturday Cup');
        type('Event name', 'Friday Cup');

        await click('link', 'LANs');

        expect(address()).toBe('/lans');
    });
});

describe('a tournament that has started', () => {
    it('keeps its start, and says why', async () => {
        await openListing(started);

        expect(screen.getByLabelText('Start date')).toBeDisabled();
        expect(screen.getByLabelText('Start time')).toBeDisabled();
        expect(screen.getByLabelText('Start date')).toHaveAccessibleDescription(CANT_MOVE_START);
    });

    it.each([
        ['an earlier last day', () => type('Last day', '2027-03-03'), { endDate: '2027-03-03' }],
        ['no last day', () => check('Does it run more than one day?'), { endDate: null }],
    ])('asks before %s completes it', async (_, change, changes) => {
        await openListing(started);
        change();

        await save();
        expect(question()).toHaveTextContent(ENDS_NOW);
        await click('button', 'Keep editing');
        expect(question()).toBeNull();
        expect(listingSavesSent()).toEqual([]);

        await save();
        await click('button', 'Save changes');
        await settleAll();
        expect(listingSavesSent()).toEqual([changes]);
    });

    it('does not ask while it still runs today or later, or about anything else', async () => {
        await openListing(started);

        type('Last day', '2027-03-04');
        await save();
        type('Event name', 'Saturday Cup');
        await save();

        expect(listingSavesSent()).toEqual([{ endDate: '2027-03-04' }, { name: 'Saturday Cup' }]);
    });
});

it('says the save worked when it also ended the event', async () => {
    await openListing(started);
    type('Last day', '2027-03-03');
    await save();
    failNext('get', '/events/cup/listing', apiError(409, "This event is over, so it can't be changed."));
    await click('button', 'Save changes');
    await settleAll();

    expect(savedNotice()).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent("This event is over, so it can't be changed.");
});

describe('bullets written by uSync staff', () => {
    it('are not offered on a listing without any', async () => {
        await openListing(listingToEdit());

        expect(screen.queryByLabelText('Detail bullets')).toBeNull();
        expect(screen.queryByLabelText('Fee bullets')).toBeNull();
    });

    it('can be edited and removed', async () => {
        await openListing(listingToEdit({ details: ['Swiss', '4v4'], feeDetails: ['Team Fee: $100'] }));
        expect(screen.getByLabelText('Detail bullets')).toHaveValue('Swiss\n4v4');
        expect(screen.getByLabelText('Detail bullets')).toHaveAccessibleName('Detail bullets');
        expect(screen.getByText(/Shown instead of your description/)).toBeInTheDocument();
        expect(screen.getByText(/Shown instead of your entry fee and prize/)).toBeInTheDocument();

        type('Detail bullets', ' Double elimination \n\n4v4');
        type('Fee bullets', '');
        await save();

        expect(listingSavesSent()).toEqual([{ details: ['Double elimination', '4v4'], feeDetails: [] }]);
        expect(screen.getByLabelText('Detail bullets')).toHaveValue('Double elimination\n4v4');
        expect(screen.queryByLabelText('Fee bullets')).toBeNull();
    });

    it("don't let a fee without an amount go unsaid, and leave the prize unanswered", async () => {
        await openListing(
            listingToEdit({ feeDetails: ['Team Fee: $100'], entryFeeCents: null, prizeCents: null, prizeBasis: null }),
        );
        expect(screen.getByRole('radio', { name: 'None' })).not.toBeChecked();
        type('Event name', 'Saturday Cup');
        pick(/^Paid/);
        await save();

        expect(listingSavesSent()).toEqual([]);
        expect(screen.getByLabelText('Entry fee per player')).toHaveAccessibleDescription(
            "Add the entry fee per player, or pick Free if it's free.",
        );

        type('Entry fee per player', '25');
        await save();
        expect(listingSavesSent()).toEqual([{ name: 'Saturday Cup', entryFeeCents: 2500 }]);
    });

    it('need an entry fee in their place', async () => {
        await openListing(listingToEdit({ feeDetails: ['Team Fee: $100'], entryFeeCents: null }));
        const problem = "Add the entry fee per player, 0 if it's free, or a fee bullet.";
        failNext('patch', '/events/cup', publishRefused({ field: 'entryFeeCents', message: problem }));

        type('Fee bullets', '');
        await save();
        expect(screen.getByRole('group', { name: 'Is it free or paid?' })).toHaveAccessibleDescription(problem);

        pick(/^Free/);
        await save();
        expect(listingSavesSent().slice(1)).toEqual([{ feeDetails: [], entryFeeCents: 0 }]);
    });
});

describe('an event that cannot be edited', () => {
    it.each([
        "This event is over, so it can't be changed.",
        'This event was cancelled.',
        "uSync hosts this event, so it isn't edited as a listed one.",
    ])('says why: %s', async (reason) => {
        failNext('get', '/events/cup/listing', apiError(409, reason));
        await openAddress('/host/listed/cup/edit');

        expect(screen.getByRole('alert')).toHaveTextContent(reason);
        expect(screen.getByRole('link', { name: 'Go to your Event Dashboard' })).toHaveAttribute(
            'href',
            '/dashboard?tab=hosting',
        );
    });

    it("isn't offered on the dashboard when the API doesn't allow it", async () => {
        haveListing(listingToEdit({ name: 'Old Cup', stage: 'complete' }));
        await openAddress('/dashboard?tab=hosting');

        expect(screen.getByRole('heading', { name: 'Old Cup' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Edit Old Cup' })).toBeNull();
    });

    it("isn't found for anyone but its owner", async () => {
        await openAddress('/host/listed/theirs/edit');

        expect(screen.getByRole('heading', { name: "This event isn't here" })).toBeInTheDocument();
    });

    it('can be loaded again when that failed', async () => {
        failNext('get', '/events/cup/listing', offline);
        await openListing(listingToEdit());

        await click('button', 'Try again');
        await settleAll();

        expect(screen.getByLabelText('Event name')).toHaveValue('Friday Cup');
    });
});

it.each(['tournament', 'lan', 'convention', 'league'] as const)(
    'is offered on the dashboard for every type, such as a %s',
    async (eventType) => {
        haveListing(listingToEdit({ eventType, name: 'Autumn Event' }));
        await openAddress('/dashboard?tab=hosting');

        await click('link', 'Edit Autumn Event');
        await settleAll();

        expect(screen.getByLabelText('Event name')).toHaveValue('Autumn Event');
    },
);
