import { fireEvent, screen, within } from '@testing-library/react';
import { inBrowserTimezone, click, NEW_YORK, type } from 'test/eventFormPage';
import { openListing, save, savedNotice } from 'test/editListingPage';
import { apiError, failNext, havePlaces, listingSavesSent, publishRefused } from 'test/fakeEventApi';
import type { FoundPlace } from 'test/fakeEventApi';
import { listingToEdit } from 'test/ownListings';
import { settleAll } from 'test/settle';
import type { ListingToEdit } from 'services/events';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const CHICAGO = 'America/Chicago';
const NOW = new Date('2027-03-04T12:00:00Z');
const ENDS_NOW = "This ends your event now. It will show as completed, and you won't be able to edit it any more.";
const SEARCH_DOWN = /The address search is down right now/;

const sanFrancisco: FoundPlace = {
    reference: 'san-francisco',
    address: '1, Example Plaza, San Francisco, California, 94103, United States',
    city: 'San Francisco',
    state: 'CA',
    exact: true,
    timezone: 'America/Los_Angeles',
};
const evanston: FoundPlace = {
    ...sanFrancisco,
    reference: 'evanston',
    address: '2, Example Plaza, Evanston, Illinois, 60201, United States',
    city: 'Evanston',
    state: 'IL',
    timezone: CHICAGO,
};

/** A LAN in Chicago that starts at 7:00 PM on March 5, unless told otherwise. */
const lan = (fields: Partial<ListingToEdit> = {}): ListingToEdit =>
    listingToEdit({
        eventType: 'lan',
        name: 'River Brawl',
        game: 'halo',
        gameTitle: null,
        gameMode: null,
        platform: null,
        bestOf: null,
        regions: [],
        skills: [],
        startsAt: '2027-03-06T01:00:00Z',
        endDate: '2027-03-07',
        timezone: CHICAGO,
        address: '1 Example St, Chicago',
        city: 'Chicago',
        state: 'IL',
        location: 'Chicago, IL',
        matchedAddress: '1, Example Street, Chicago, Illinois, 60601, United States',
        ...fields,
    });
const byHand: Partial<ListingToEdit> = { address: 'The old mill', matchedAddress: null };
const textOnly: Partial<ListingToEdit> = {
    address: null,
    city: null,
    state: null,
    matchedAddress: null,
    location: 'The old mill, Chicago',
};

beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
    inBrowserTimezone(NEW_YORK);
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

const question = () => screen.queryByRole('dialog');
const address = () => screen.getByLabelText('Address');
const find = async (typed: string) => {
    type('Address', typed);
    await click('button', 'Find');
};
const pickMatch = async (place: FoundPlace) => {
    fireEvent.click(screen.getByRole('button', { name: place.address }));
    await settleAll();
};
const move = async (place: FoundPlace) => {
    havePlaces(sanFrancisco, evanston);
    await find('Example Plaza');
    await pickMatch(place);
};

describe('a LAN', () => {
    it('opens from the dashboard with its current values', async () => {
        const view = await openListing(lan());
        await view.goTo('/dashboard?tab=hosting');
        await settleAll();
        await click('link', 'Edit River Brawl');
        await settleAll();

        expect(view.address()).toBe('/host/listed/cup/edit');
        expect(screen.getByLabelText('Game')).toHaveValue('halo');
        expect(screen.getByLabelText('Team size')).toHaveValue('4v4');
        expect(address()).toHaveValue('1 Example St, Chicago');
        expect(screen.getByText('1, Example Street, Chicago, Illinois, 60601, United States')).toHaveTextContent(
            'Picked:',
        );
        expect(screen.queryByLabelText('City')).toBeNull();
        expect(screen.getByLabelText('Start date')).toHaveValue('2027-03-05');
        expect(screen.getByLabelText('Start time')).toHaveValue('19:00');
        expect(screen.getByLabelText('Last day')).toHaveValue('2027-03-07');
        expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    });

    it('moves to the match picked once it is saved, and keeps its local start', async () => {
        await openListing(lan());
        await move(sanFrancisco);

        expect(screen.getByText('Still 7:00 PM, now Pacific time')).toBeInTheDocument();
        expect(listingSavesSent()).toEqual([]);
        await save();

        expect(listingSavesSent()).toEqual([{ address: 'Example Plaza', reference: 'san-francisco' }]);
        expect(savedNotice()).toBeInTheDocument();
        expect(screen.getByText(sanFrancisco.address)).toHaveTextContent('Picked:');
        expect(screen.getByLabelText('Start time')).toHaveValue('19:00');
        expect(screen.getByText(/in Pacific Time/)).toBeInTheDocument();
    });

    it('says nothing about the start when the new address is in the same timezone', async () => {
        await openListing(lan());
        await move(evanston);

        expect(screen.queryByText(/^Still/)).toBeNull();
    });

    it('sends the start when it is changed too, even to the same moment', async () => {
        await openListing(lan());
        await move(sanFrancisco);
        type('Start time', '17:00');
        await save();

        expect(listingSavesSent()).toEqual([
            { address: 'Example Plaza', reference: 'san-francisco', startsAt: '2027-03-06T01:00:00.000Z' },
        ]);
    });

    it('sends only a new start, in the timezone of the venue', async () => {
        await openListing(lan());
        type('Start time', '18:30');
        await save();

        expect(listingSavesSent()).toEqual([{ startsAt: '2027-03-06T00:30:00.000Z' }]);
    });

    it('keeps its game and team size once it has a staff-built bracket, and says why', async () => {
        await openListing(lan({ hasStaffBuiltBracket: true }));

        expect(screen.getByLabelText('Game')).toBeDisabled();
        expect(screen.getByLabelText('Game')).toHaveAccessibleDescription(
            "uSync staff built a bracket for this LAN, so its game can't change.",
        );
        expect(screen.getByLabelText('Team size')).toBeDisabled();
        expect(screen.getByLabelText('Team size')).toHaveAccessibleDescription(
            "uSync staff built a bracket for this LAN, so its team size can't change.",
        );
    });

    it('can change its game and team size without one', async () => {
        await openListing(lan());
        type('Game', 'call_of_duty');
        type('Team size', '2v2');
        await save();

        expect(listingSavesSent()).toEqual([{ game: 'call_of_duty', teamSize: '2v2' }]);
    });
});

it('edits a convention, which has no game or team size', async () => {
    await openListing(lan({ eventType: 'convention', game: null, teamSize: null }));
    expect(screen.queryByLabelText('Game')).toBeNull();
    expect(screen.queryByLabelText('Team size')).toBeNull();

    await move(evanston);
    await save();

    expect(listingSavesSent()).toEqual([{ address: 'Example Plaza', reference: 'evanston' }]);
});

describe('a LAN with only a text location', () => {
    it('shows it, and keeps it through other changes', async () => {
        await openListing(lan(textOnly));
        expect(screen.getByText(/The old mill, Chicago/)).toBeInTheDocument();
        expect(address()).toHaveValue('');

        type('Event name', 'Lake Brawl');
        await save();

        expect(listingSavesSent()).toEqual([{ name: 'Lake Brawl' }]);
        expect(screen.getByText(/The old mill, Chicago/)).toBeInTheDocument();
    });

    it('gives it up for a new address', async () => {
        await openListing(lan(textOnly));
        await move(evanston);
        await save();

        expect(listingSavesSent()).toEqual([{ address: 'Example Plaza', reference: 'evanston' }]);
        expect(screen.queryByText(/The old mill, Chicago/)).toBeNull();
    });

    it('sends the timezone with a place entered by hand, though it stays the same', async () => {
        await openListing(lan(textOnly));
        await find('The new mill');
        await click('button', 'Enter the city, state and timezone yourself');
        type('City', 'Joliet');
        type('State', 'IL');
        await save();

        expect(listingSavesSent()).toEqual([
            { address: 'The new mill', city: 'Joliet', state: 'IL', timezone: CHICAGO },
        ]);
    });
});

describe('a place entered by hand', () => {
    it('shows as it is, and sends no start when only the timezone changes', async () => {
        await openListing(lan(byHand));
        expect(screen.getByLabelText('City')).toHaveValue('Chicago');
        expect(screen.getByLabelText('State')).toHaveValue('IL');

        type('Timezone', 'America/Denver');
        expect(screen.getByText('Still 7:00 PM, now Mountain time')).toBeInTheDocument();
        await save();

        expect(listingSavesSent()).toEqual([
            { address: 'The old mill', city: 'Chicago', state: 'IL', timezone: 'America/Denver' },
        ]);
    });

    it('shows a province that staff picked', async () => {
        await openListing(lan({ ...byHand, city: 'Windsor', state: 'ON', timezone: 'America/Toronto' }));

        expect(screen.getByLabelText('State')).toHaveValue('ON');
    });

    it('is replaced by a match', async () => {
        await openListing(lan(byHand));
        await move(evanston);
        await save();

        expect(listingSavesSent()).toEqual([{ address: 'Example Plaza', reference: 'evanston' }]);
        expect(screen.queryByLabelText('City')).toBeNull();
    });
});

describe('an address that cannot be saved', () => {
    it('keeps what was typed when the search is down, and takes the place by hand', async () => {
        await openListing(lan());
        failNext('post', '/addresses/search', apiError(503, 'down'));
        await find('The new mill');
        expect(screen.getByRole('alert')).toHaveTextContent(SEARCH_DOWN);
        expect(address()).toHaveValue('The new mill');

        await click('button', 'Enter the city, state and timezone yourself');
        type('City', 'Joliet');
        type('State', 'IL');
        await save();

        expect(listingSavesSent()).toEqual([
            { address: 'The new mill', city: 'Joliet', state: 'IL', timezone: CHICAGO },
        ]);
    });

    it('says when the match is gone, and keeps everything typed', async () => {
        await openListing(lan());
        await move(evanston);
        havePlaces();
        type('Event name', 'Lake Brawl');
        await save();

        expect(address()).toHaveAccessibleDescription("That address can't be found any more. Search for it again.");
        expect(address()).toHaveValue('Example Plaza');
        expect(screen.getByLabelText('Event name')).toHaveValue('Lake Brawl');
        expect(savedNotice()).toBeNull();
    });

    it('says when the search went down before the save, and takes the place by hand', async () => {
        await openListing(lan());
        await move(evanston);
        failNext('patch', '/events/cup', apiError(503, 'The address search is down right now.'));
        await save();
        expect(address()).toHaveAccessibleDescription(SEARCH_DOWN);
        expect(address()).toHaveValue('Example Plaza');

        await click('button', 'Enter the city, state and timezone yourself');
        expect(screen.getByLabelText('City')).toHaveFocus();
        type('City', 'Evanston');
        type('State', 'IL');
        await save();

        expect(listingSavesSent().slice(1)).toEqual([
            { address: 'Example Plaza', city: 'Evanston', state: 'IL', timezone: CHICAGO },
        ]);
    });

    it('stops saying to pick a match once one is picked', async () => {
        havePlaces(evanston);
        await openListing(lan());
        const problem = 'Search for the address and pick one of the matches, or enter its city, state and timezone.';
        failNext('patch', '/events/cup', publishRefused({ field: 'address', message: problem }));
        type('Address', 'Example Plaza');
        await save();
        expect(address()).toHaveAccessibleDescription(problem);

        await click('button', 'Find');
        await pickMatch(evanston);

        expect(address()).toBeValid();
        await save();
        expect(listingSavesSent().slice(1)).toEqual([{ address: 'Example Plaza', reference: 'evanston' }]);
    });

    it('sends nothing once the old address is typed back', async () => {
        await openListing(lan());
        await move(sanFrancisco);
        type('Address', '1 Example St, Chicago');

        expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    });
});

describe('a LAN with paid passes', () => {
    const PASSES_SOLD = "12 passes sold. uSync won't tell buyers, so contact them yourself.";

    it.each([
        ['its start', async () => type('Start time', '18:30'), { startsAt: '2027-03-06T00:30:00.000Z' }],
        ['its last day', async () => type('Last day', '2027-03-08'), { endDate: '2027-03-08' }],
        ['its address', () => move(evanston), { address: 'Example Plaza', reference: 'evanston' }],
    ])('asks before changing %s', async (_, change, changes) => {
        await openListing(lan({ paidPasses: 12 }));
        await change();

        await save();
        expect(question()).toHaveTextContent(PASSES_SOLD);
        expect(listingSavesSent()).toEqual([]);

        await click('button', 'Save changes');
        await settleAll();
        expect(listingSavesSent()).toEqual([changes]);
    });

    it('counts one pass in the singular', async () => {
        await openListing(lan({ paidPasses: 1 }));
        type('Last day', '2027-03-08');
        await save();

        expect(question()).toHaveTextContent("1 pass sold. uSync won't tell the buyer, so contact them yourself.");
    });

    it('does not ask about anything else', async () => {
        await openListing(lan({ paidPasses: 12 }));
        type('Event name', 'Lake Brawl');
        await save();

        expect(question()).toBeNull();
        expect(listingSavesSent()).toEqual([{ name: 'Lake Brawl' }]);
    });
});

it('does not ask about buyers when no passes are sold', async () => {
    await openListing(lan());
    type('Last day', '2027-03-08');
    await save();

    expect(listingSavesSent()).toEqual([{ endDate: '2027-03-08' }]);
});

describe('a LAN that has started', () => {
    const started = lan({ stage: 'underway', startsAt: '2027-03-03T01:00:00Z', endDate: '2027-03-08' });

    it('asks before an earlier last day completes it', async () => {
        await openListing(started);
        type('Last day', '2027-03-03');
        await save();

        expect(question()).toHaveTextContent(ENDS_NOW);
        await click('button', 'Save changes');
        await settleAll();
        expect(listingSavesSent()).toEqual([{ endDate: '2027-03-03' }]);
    });

    it('shows why it cannot move to another timezone', async () => {
        const reason = 'This event has started, so only uSync can move its start. Contact uSync support.';
        await openListing(started);
        await move(sanFrancisco);
        failNext('patch', '/events/cup', apiError(409, reason));
        await save();

        expect(within(screen.getByRole('alert')).getByText(new RegExp(reason))).toBeInTheDocument();
        expect(address()).toHaveValue('Example Plaza');
    });
});
