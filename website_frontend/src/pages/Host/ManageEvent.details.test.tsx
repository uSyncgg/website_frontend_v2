import { screen, within } from '@testing-library/react';
import { eventToManage, openManagePage } from 'test/managePage';
import { evanston, find, move, sanFrancisco } from 'test/places';
import type { HostedEvent } from 'services/brackets';
import { click, setUpEventFormPage, type } from 'test/eventFormPage';
import {
    apiError,
    detailSavesSent,
    failNext,
    haveFullEvent,
    havePlaces,
    holdSaves,
    picksSent,
    publishRefused,
} from 'test/fakeEventApi';
import { eventAdmin } from 'test/hostedEvent';
import { passSeconds, settleAll } from 'test/settle';

// A hosted event's name, description and address change on its manage page (#388).

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();

const MATCHED = '1, Example Street, Chicago, Illinois, 60601, United States';
type Place = { address: string | null; matchedAddress: string | null };

const open = async (
    overrides: Partial<HostedEvent> = {},
    { address, matchedAddress }: Place = { address: null, matchedAddress: null },
) => {
    const event = eventToManage(overrides);
    haveFullEvent(event, address, matchedAddress);
    const { address: openAddress } = await openManagePage(event);
    await settleAll();
    return { id: event.id, event, openAddress };
};

/** A LAN in Chicago that starts at 7:00 PM on July 10. */
const lan: Partial<HostedEvent> = {
    eventType: 'lan',
    locationType: 'in_person',
    venue: 'Chicago, IL',
    timezone: 'America/Chicago',
    startsAt: '2027-07-11T00:00:00+00:00',
};
const openLan = (overrides: Partial<HostedEvent> = {}) =>
    open({ ...lan, ...overrides }, { address: '1 Example St, Chicago', matchedAddress: MATCHED });

const nameField = () => screen.getByLabelText('Event name');
const address = () => screen.getByLabelText('Address');
const nameCard = () => screen.queryByRole('region', { name: 'Name & description' });
const addressCard = () => screen.queryByRole('region', { name: 'Venue' });

const saveDetails = async () => {
    await click('button', 'Save name & description');
    await settleAll();
};
const saveAddress = async () => {
    await click('button', 'Save address');
    await settleAll();
};
const byEventAdmin: Partial<HostedEvent> = { isEventOwner: false, admins: [eventAdmin('HostCo', 'accepted')] };

describe('the name and description', () => {
    it.each<[string, Partial<HostedEvent>]>([
        ['its owner', {}],
        ['an event admin', byEventAdmin],
    ])('can be changed by %s, sending only what changed', async (_who, overrides) => {
        await open(overrides);
        expect(nameField()).toHaveValue('Money Cup');
        expect(screen.getByRole('button', { name: 'Save name & description' })).toBeDisabled();

        type('Event name', ' Cash Cup ');
        await saveDetails();
        expect(screen.getByRole('heading', { level: 1, name: 'Cash Cup' })).toBeInTheDocument();
        expect(screen.getByText('Saved.')).toBeInTheDocument();

        type('Description', 'Doors at 9.');
        await saveDetails();
        expect(detailSavesSent()).toEqual([{ name: 'Cash Cup' }, { description: 'Doors at 9.' }]);
    });

    it('can lose its description', async () => {
        await open();
        type('Description', '');
        await saveDetails();

        expect(detailSavesSent()).toEqual([{ description: '' }]);
        expect(screen.getByLabelText('Description')).toHaveValue('');
    });

    it('has nothing to save once the old values are typed back', async () => {
        await open();
        type('Event name', 'Cash Cup');
        type('Event name', 'Money Cup ');

        expect(screen.getByRole('button', { name: 'Save name & description' })).toBeDisabled();
    });

    it('says why a name was refused, and keeps what was typed', async () => {
        const { id } = await open();
        const reason = 'This event name is not allowed. Please choose another.';
        // How the API answers when moderation refuses a hosted event's new name.
        const refusal = apiError(422, [{ loc: ['body', 'name'], msg: reason, type: 'value_error' }]);
        failNext('patch', `/brackets/${id}`, refusal);
        type('Event name', 'Rude Cup');
        type('Description', 'Doors at 9.');
        await saveDetails();

        expect(nameField()).toHaveAccessibleDescription(reason);
        expect(nameField()).toBeInvalid();
        expect(nameField()).toHaveValue('Rude Cup');
        expect(screen.getByLabelText('Description')).toHaveValue('Doors at 9.');
        expect(screen.getByRole('heading', { level: 1, name: 'Money Cup' })).toBeInTheDocument();

        type('Event name', 'Nice Cup');
        expect(nameField()).toBeValid();
        await saveDetails();
        expect(detailSavesSent()[1]).toEqual({ name: 'Nice Cup', description: 'Doors at 9.' });
    });

    it('says so when the name is empty', async () => {
        await open();
        type('Event name', '  ');
        await saveDetails();

        expect(nameField()).toHaveAccessibleDescription('Give the event a name.');
    });

    it('says why nothing was saved when the event changed meanwhile', async () => {
        const { id } = await open();
        failNext('patch', `/brackets/${id}`, apiError(409, 'This event was cancelled.'));
        type('Event name', 'Cash Cup');
        await saveDetails();

        expect(within(nameCard() ?? document.body).getByRole('alert')).toHaveTextContent(
            "Your changes weren't saved. This event was cancelled.",
        );
        expect(nameField()).toHaveValue('Cash Cup');
    });

    it('keeps what is typed when the event is loaded again, and follows what is not', async () => {
        const { event } = await open();
        type('Event name', 'Cash Cup');
        haveFullEvent({ ...event, description: 'Changed by an event admin.' });
        await passSeconds(30);

        expect(nameField()).toHaveValue('Cash Cup');
        expect(screen.getByLabelText('Description')).toHaveValue('Changed by an event admin.');
        await saveDetails();
        expect(detailSavesSent()).toEqual([{ name: 'Cash Cup' }]);
    });

    it('cannot be edited or sent again during a save', async () => {
        await open();
        const release = holdSaves();
        type('Event name', 'Cash Cup');
        await click('button', 'Save name & description');

        expect(nameField()).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
        release();
        await settleAll();
        expect(nameField()).toBeEnabled();
    });
});

describe('the address', () => {
    it.each<[string, Partial<HostedEvent>]>([
        ['its owner', {}],
        ['an event admin', byEventAdmin],
    ])('moves the LAN to the match picked by %s once it is saved', async (_who, overrides) => {
        await openLan(overrides);
        expect(address()).toHaveValue('1 Example St, Chicago');
        expect(screen.getByText(MATCHED)).toHaveTextContent('Picked:');
        expect(screen.getByText(/Everyone entered will be notified of a new address\./)).toBeInTheDocument();
        expect(screen.getByText(/In another timezone, the local start time stays the same\./)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save address' })).toBeDisabled();

        await move(sanFrancisco);
        expect(screen.getByText('Still 7:00 PM, now Pacific time')).toBeInTheDocument();
        expect(picksSent()).toEqual([]);
        await saveAddress();

        expect(picksSent()).toEqual([{ address: 'Example Plaza', reference: 'san-francisco' }]);
        expect(detailSavesSent()).toEqual([]);
        expect(screen.getByText('Saved.')).toBeInTheDocument();
        expect(screen.getByText(sanFrancisco.address)).toHaveTextContent('Picked:');
        expect(screen.getAllByText('San Francisco, CA')).not.toHaveLength(0);
        expect(screen.queryByText(/^Still/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save address' })).toBeDisabled();
    });

    it('says it was saved, but not that the page shows it, when the event cannot be loaded again', async () => {
        const { id } = await openLan();
        await move(sanFrancisco);
        failNext('get', `/brackets/${id}`, apiError(500, 'Server error'));
        await saveAddress();

        expect(
            screen.getByText(
                "Saved, but we couldn't load the event again. This page may show its old place and start until you refresh it.",
            ),
        ).toBeInTheDocument();
        expect(screen.queryByText('Saved.')).not.toBeInTheDocument();
        expect(address()).toHaveValue('Example Plaza');
        expect(screen.getByRole('button', { name: 'Save address' })).toBeDisabled();

        await passSeconds(30);
        expect(screen.getAllByText('San Francisco, CA')).not.toHaveLength(0);
        expect(screen.queryByText(/^Still/)).not.toBeInTheDocument();
    });

    it('says nothing about the start in the same timezone', async () => {
        await openLan();
        await move(evanston);

        expect(screen.queryByText(/^Still/)).not.toBeInTheDocument();
    });

    it('has to be picked before it can be saved', async () => {
        await openLan();
        havePlaces(evanston);
        await find('Example Plaza');

        expect(screen.getByRole('button', { name: 'Save address' })).toBeDisabled();
    });

    it('replaces the place of an older LAN, whose start time has no known timezone', async () => {
        await open({ ...lan, venue: 'The old mill, Chicago', timezone: null });
        expect(screen.getByText('The old mill, Chicago. It stays until you save a new address.')).toBeInTheDocument();
        expect(screen.queryByText(/the local start time stays/)).not.toBeInTheDocument();

        await move(evanston);
        await saveAddress();
        expect(picksSent()).toEqual([{ address: 'Example Plaza', reference: 'evanston' }]);
        expect(screen.queryByText(/It stays until you save a new address/)).not.toBeInTheDocument();
    });

    it('never offers to enter the place by hand', async () => {
        const { id } = await openLan();
        const byHand = () => screen.queryByText(/yourself/);

        havePlaces();
        await find('The new mill');
        expect(screen.getByText("We couldn't find that address. Check it for typos.")).toBeInTheDocument();
        expect(byHand()).not.toBeInTheDocument();

        failNext('post', '/addresses/search', apiError(503, 'down'));
        await click('button', 'Find');
        expect(screen.getByRole('alert')).toHaveTextContent(
            'The address search is down right now, so this says nothing about your address. Try again later.',
        );
        expect(byHand()).not.toBeInTheDocument();

        await move(evanston);
        expect(byHand()).not.toBeInTheDocument();
        failNext('put', `/events/${id}/address`, apiError(503, 'down'));
        await saveAddress();
        expect(address()).toHaveAccessibleDescription(
            'The address search is down right now, so this says nothing about your address. Try again later.',
        );
        expect(byHand()).not.toBeInTheDocument();
        expect(address()).toHaveValue('Example Plaza');
    });

    it('says when the match is gone, until another is picked', async () => {
        await openLan();
        await move(sanFrancisco);
        havePlaces();
        await saveAddress();
        expect(address()).toHaveAccessibleDescription("That address can't be found any more. Search for it again.");

        await move(evanston);
        expect(address()).toBeValid();
    });

    it('says when the start has already passed there', async () => {
        const { id } = await openLan();
        await move(sanFrancisco);
        const message = "In this address's timezone, the event's start has already passed.";
        failNext('put', `/events/${id}/address`, publishRefused({ field: 'address', message }));
        await saveAddress();

        expect(address()).toHaveAccessibleDescription(message);
        expect(address()).toHaveValue('Example Plaza');
    });

    it('says why a live LAN cannot move to another timezone', async () => {
        const { id } = await openLan({ stage: 'live' });
        await move(sanFrancisco);
        const reason = 'The bracket is live, so only uSync can move this event to another timezone.';
        failNext('put', `/events/${id}/address`, apiError(409, reason));
        await saveAddress();

        expect(screen.getByRole('alert')).toHaveTextContent(reason);
    });

    it('says so when the current one cannot be loaded', async () => {
        const event = eventToManage(lan);
        haveFullEvent(event, '1 Example St, Chicago', MATCHED);
        failNext('get', `/events/${event.id}/address`, apiError(500, 'Server error'));
        await openManagePage(event);
        await settleAll();

        expect(within(addressCard() ?? document.body).getByRole('alert')).toHaveTextContent(
            "We couldn't load the address. Refresh the page to change it.",
        );
        expect(screen.queryByLabelText('Address')).not.toBeInTheDocument();
        expect(nameField()).toBeEnabled();
    });
});

it.each(['tournament', 'league'])('has no address for an online %s', async (eventType) => {
    await open({ eventType });

    expect(nameCard()).toBeInTheDocument();
    expect(addressCard()).not.toBeInTheDocument();
});

it.each(['registration', 'seeding', 'live', 'complete'])('can change while the event is %s', async (stage) => {
    await openLan({ stage });

    expect(nameCard()).toBeInTheDocument();
    expect(addressCard()).toBeInTheDocument();
});

it.each<[string, Partial<HostedEvent>]>([
    ['a paid out event', { stage: 'paid_out' }],
    ['a cancelled event', { stage: 'cancelled' }],
    ["a listed LAN's bracket", { listedLan: true }],
])('cannot change for %s', async (_what, overrides) => {
    await openLan(overrides);

    expect(nameCard()).not.toBeInTheDocument();
    expect(addressCard()).not.toBeInTheDocument();
});

describe('leaving with something unsaved', () => {
    const question = () => screen.queryByRole('dialog', { name: 'Leave without saving?' });

    it('asks first, and keeps what was typed', async () => {
        const { id, openAddress } = await open();
        type('Event name', 'Cash Cup');

        await click('link', 'Event Dashboard');
        expect(question()).toBeInTheDocument();
        await click('button', 'Keep editing');
        expect(openAddress()).toBe(`/host/events/${id}`);
        expect(nameField()).toHaveValue('Cash Cup');

        await click('link', 'Event Dashboard');
        await click('button', 'Leave without saving');
        expect(openAddress()).toBe('/dashboard?tab=hosting');
        expect(detailSavesSent()).toEqual([]);
    });

    it("asks before another of the event's tabs opens", async () => {
        await open();
        type('Description', 'Doors at 9.');

        await click('link', 'Queue');
        expect(question()).toBeInTheDocument();
    });

    it('asks about an address that was typed but not picked', async () => {
        await openLan();
        type('Address', 'Example Plaza');

        await click('link', 'Event Dashboard');
        expect(question()).toBeInTheDocument();
    });

    it('still asks about one card once the other is saved', async () => {
        await openLan();
        type('Event name', 'Cash Cup');
        type('Address', 'Example Plaza');
        await saveDetails();

        await click('link', 'Event Dashboard');
        expect(question()).toBeInTheDocument();
    });

    it.each<[string, () => Promise<void>]>([
        ['nothing was changed', () => Promise.resolve()],
        [
            'it was typed back',
            async () => {
                type('Event name', 'Cash Cup');
                type('Event name', 'Money Cup');
            },
        ],
        [
            'it was saved',
            async () => {
                type('Event name', 'Cash Cup');
                await saveDetails();
            },
        ],
    ])("doesn't ask when %s", async (_what, edit) => {
        const { openAddress } = await open();
        await edit();

        await click('link', 'Event Dashboard');
        expect(question()).toBeNull();
        expect(openAddress()).toBe('/dashboard?tab=hosting');
    });
});
