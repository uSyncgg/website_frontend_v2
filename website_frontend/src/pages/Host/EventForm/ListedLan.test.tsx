import { act, fireEvent, screen } from '@testing-library/react';
import type { SavedDraftFields } from 'services/eventDrafts';
import {
    click,
    inBrowserTimezone,
    next,
    NEW_YORK,
    openForm,
    openStep,
    pick,
    saveBodies,
    savedTournament,
    setUpEventFormPage,
    stepTitle,
    type,
} from 'test/eventFormPage';
import {
    apiError,
    failNext,
    failSaves,
    haveDraft,
    havePlaces,
    haveProblems,
    holdPicks,
    holdSaves,
    offline,
    picksSent,
    publishesSent,
    savedDraft,
    savesSent,
    searchesSent,
} from 'test/fakeEventApi';
import type { FoundPlace } from 'test/fakeEventApi';
import { passSeconds, settle } from 'test/settle';
import { EVENT_FORM_PATH } from 'utils/eventFormUrl';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();

const LOS_ANGELES = 'America/Los_Angeles';
const BY_HAND = 'Enter the city, state and timezone yourself';
const EXACT_PIN = /The map will show this exact location to everyone\./;

const dayton: FoundPlace = {
    reference: 'dayton',
    address: '1, Example Plaza, Dayton, Ohio, 45402, United States',
    city: 'Dayton',
    state: 'OH',
    exact: true,
    timezone: NEW_YORK,
};
const sanFrancisco: FoundPlace = {
    reference: 'san-francisco',
    address: '1, Example Plaza, San Francisco, California, 94103, United States',
    city: 'San Francisco',
    state: 'CA',
    exact: true,
    timezone: LOS_ANGELES,
};
const wholeStreet: FoundPlace = { ...sanFrancisco, reference: 'street', address: 'Example Plaza', exact: false };

const savedPick = ({ reference: _reference, ...match }: FoundPlace) => ({
    ...match,
    latitude: 39.76,
    longitude: -84.19,
});

const lanWithoutPlace: SavedDraftFields = {
    hostProfile: 'hostpub',
    hosting: 'listed',
    eventType: 'lan',
    name: 'River Brawl',
    externalUrl: 'https://example.gg/river-brawl',
    game: 'halo',
    teamSize: '4v4',
};
const lanInDayton: SavedDraftFields = {
    ...lanWithoutPlace,
    address: '1 Example Plaza',
    addressMatch: savedPick(dayton),
    startsAt: '2027-03-06T00:00:00Z',
    endDate: '2027-03-07',
};
const lanByHand: SavedDraftFields = {
    ...lanInDayton,
    addressMatch: undefined,
    address: 'The old mill',
    city: 'Dayton',
    state: 'OH',
    timezone: NEW_YORK,
};

const openLan = (form: SavedDraftFields = lanWithoutPlace, step = 'basics') => {
    haveDraft('draft-1', form);
    return openForm(`?draft=draft-1&step=${step}`);
};
const find = async (address: string) => {
    type('Address', address);
    await click('button', 'Find');
};
// The save before it, then the pick itself.
const pickMatch = async (place: FoundPlace) => {
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${place.address}`) }));
    await settle();
    await settle();
    await settle();
};
const expectStart = (date: string, time: string) => {
    expect(screen.getByLabelText('Start date')).toHaveValue(date);
    expect(screen.getByLabelText('Start time')).toHaveValue(time);
};
const reviewed = () => {
    const values = screen.getAllByRole('definition');
    return screen.getAllByRole('term').map((term, index) => `${term.textContent}: ${values[index].textContent}`);
};

describe('posting', () => {
    it('takes a listed LAN from an empty form to its public page, from a browser in another timezone', async () => {
        inBrowserTimezone(LOS_ANGELES);
        havePlaces(dayton, sanFrancisco);
        const view = await openForm();
        pick(/Listed on uSync/);
        pick(/LAN/);
        type('Event name', 'River Brawl');
        type('Link to your event', 'https://example.gg/river-brawl');
        expect(screen.getByLabelText('Game')).toHaveValue('');
        type('Game', 'halo');
        type('Team size', '4v4');
        expect(screen.getByLabelText('Start date')).toBeDisabled();
        expect(screen.getByLabelText('Start time')).toBeDisabled();
        await find('1 Example Plaza');
        await pickMatch(dayton);

        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1`);
        expect(screen.getByLabelText('Start date')).toBeEnabled();
        expect(screen.getByText('The local time at the venue, in Eastern Time (America/New_York)')).toBeInTheDocument();
        type('Start date', '2027-03-05');
        type('Start time', '19:00');
        type('Last day', '2027-03-07');
        await next();
        expect(stepTitle()).toBe('Details');
        await next();
        pick(/Free/);
        await next();
        await settle();

        expect(savedDraft('draft-1')).toEqual({
            ...lanInDayton,
            startsAt: '2027-03-06T00:00:00.000Z',
            entryFeeCents: 0,
        });
        expect(reviewed()).toEqual(
            expect.arrayContaining([
                'Game: Halo',
                'Team size: 4v4',
                'Address: 1 Example Plaza',
                `On the map: ${dayton.address}`,
                'Starts: Friday, March 5, 2027 at 7:00 PM, Eastern Time (America/New_York)',
                'Last day: Sunday, March 7, 2027',
            ]),
        );
        await click('button', 'Publish');
        await settle();
        expect(publishesSent()).toHaveLength(1);
        expect(view.address()).toBe('/lans/friday-cup');
    });

    it('takes a convention, with no game or team size and a price per person', async () => {
        const convention: SavedDraftFields = {
            ...lanInDayton,
            eventType: 'convention',
            game: undefined,
            teamSize: undefined,
        };
        const view = await openLan(convention);
        expect(screen.queryByLabelText('Game')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Team size')).not.toBeInTheDocument();

        await openStep(/Entry fee/);
        pick(/Paid/);
        expect(screen.queryByLabelText('Entry fee per player')).not.toBeInTheDocument();
        type('Price per person', '25');
        expect(screen.getByText('$25 per person')).toBeInTheDocument();
        await next();
        await settle();
        expect(reviewed()).toContain('Price: $25 per person');
        expect(reviewed().join()).not.toMatch(/Game|Team size|per team/);

        await click('button', 'Publish');
        await settle();
        expect(view.address()).toBe('/lans/friday-cup');
    });

    it('links a missing start to the address while the start is locked, and a missing last day to itself', async () => {
        haveProblems(() => ({
            errors: [
                { field: 'startsAt', message: 'Add when the event starts.' },
                { field: 'endDate', message: "Pick the event's last day." },
            ],
        }));
        await openLan(lanWithoutPlace, 'review');
        await settle();
        await click('link', 'Add when the event starts.');
        expect(screen.getByLabelText('Address')).toHaveFocus();
        await openStep(/Review/);
        await click('link', "Pick the event's last day.");
        expect(screen.getByLabelText('Last day')).toHaveFocus();
    });
});

describe('finding the address', () => {
    it('only searches when asked, and Enter asks too instead of going to the next step', async () => {
        havePlaces(dayton, sanFrancisco);
        await openLan();
        expect(screen.getByRole('button', { name: 'Find' })).toBeDisabled();
        type('Address', ' 1 Example Plaza ');
        await passSeconds(5);
        expect(searchesSent()).toEqual([]);

        fireEvent.keyDown(screen.getByLabelText('Address'), { key: 'Enter' });
        await settle();
        expect(searchesSent()).toEqual(['1 Example Plaza']);
        expect(stepTitle()).toBe('Basics');
        expect(screen.getByRole('button', { name: dayton.address })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: sanFrancisco.address })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'OpenStreetMap' })).toHaveAttribute(
            'href',
            'https://www.openstreetmap.org/copyright',
        );
    });

    it('drops what it found once the address changes', async () => {
        havePlaces(dayton);
        await openLan();
        await find('1 Example Plaza');
        type('Address', '2 Example Plaza');
        expect(screen.queryByRole('button', { name: dayton.address })).not.toBeInTheDocument();
    });

    it('says the pin is exact, or approximate when the match is', async () => {
        havePlaces(dayton, wholeStreet);
        await openLan();
        expect(screen.getByText(EXACT_PIN)).toBeInTheDocument();
        await find('Example Plaza');
        await pickMatch(wholeStreet);
        expect(screen.getByText(/the map pin will be approximate/)).toBeInTheDocument();
        expect(screen.queryByText(EXACT_PIN)).not.toBeInTheDocument();

        await click('button', 'Find');
        await pickMatch(dayton);
        expect(screen.getByText(EXACT_PIN)).toBeInTheDocument();
    });

    it.each([
        ["isn't found", undefined, /We couldn't find that address/],
        ['is searched for while the search is down', apiError(503, 'down'), /The address search is down right now/],
        ["is searched for and there's no answer", offline, /The address search is down right now/],
    ])('takes the city, state and timezone by hand when it %s', async (_why, error, message) => {
        if (error) failNext('post', '/addresses/search', error);
        await openLan();
        await find('The old mill');
        expect(screen.getByText(message)).toBeInTheDocument();

        await click('button', BY_HAND);
        expect(screen.getByLabelText('City')).toHaveFocus();
        expect(screen.getByText(/The map will show the city/)).toBeInTheDocument();
        type('City', 'Dayton');
        type('State', 'OH');
        expect(screen.getByLabelText('Start date')).toBeDisabled();
        type('Timezone', NEW_YORK);
        type('Start date', '2027-03-05');
        type('Start time', '19:00');
        type('Last day', '2027-03-07');
        await openStep(/Review/);
        await settle();

        expect(savedDraft('draft-1')).toEqual({ ...lanByHand, startsAt: '2027-03-06T00:00:00.000Z' });
        expect(reviewed()).toContain('On the map: Dayton, OH');
        await click('button', 'Publish');
        await settle();
        expect(publishesSent()).toHaveLength(1);
    });

    it('says to wait a moment after too many searches, and keeps the address', async () => {
        failNext('post', '/addresses/search', apiError(429, 'Rate limit exceeded: 10 per 1 minute'));
        await openLan();
        await find('1 Example Plaza');
        expect(screen.getByRole('alert')).toHaveTextContent('Wait a moment, then try again.');
        expect(screen.queryByRole('button', { name: BY_HAND })).not.toBeInTheDocument();
        expect(screen.getByLabelText('Address')).toHaveValue('1 Example Plaza');
    });
});

describe('picking a match', () => {
    it('waits for the save on its way, then sends the address it was found for', async () => {
        havePlaces(dayton);
        await openLan();
        const release = holdSaves();
        await find('1 Example Plaza');
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ address: '1 Example Plaza' }]);

        await pickMatch(dayton);
        expect(picksSent()).toEqual([]);
        expect(screen.getByLabelText('Address')).toHaveAttribute('readonly');
        await act(async () => release());
        await settle();
        await settle();

        expect(picksSent()).toEqual([{ address: '1 Example Plaza', reference: 'dayton' }]);
        expect(savedDraft('draft-1')?.addressMatch).toEqual(savedPick(dayton));
        expect(screen.getByText(dayton.address)).toHaveTextContent('Picked:');
        expect(screen.getByLabelText('Address')).toHaveFocus();
    });

    it('keeps edits made while it is being saved', async () => {
        havePlaces(sanFrancisco);
        await openLan(lanInDayton);
        await click('button', 'Find');
        const release = holdPicks();
        await pickMatch(sanFrancisco);
        type('Start time', '20:00');
        await act(async () => release());
        await settle();
        await passSeconds(5);
        expectStart('2027-03-05', '20:00');
        expect(savedDraft('draft-1')).toMatchObject({ startsAt: '2027-03-06T04:00:00.000Z' });
        expect(savedDraft('draft-1')?.addressMatch?.timezone).toBe(LOS_ANGELES);
    });

    it.each([
        ['the address changed somewhere else', apiError(409, 'The address changed. Pick it again.'), /Pick it again/],
        ["it can't be found any more", apiError(422, "It can't be found any more. Search again."), /Search again/],
        ['the search went down', apiError(503, 'down'), /The address search is down/],
        ['there were too many', apiError(429, 'Rate limit exceeded'), /Wait a moment/],
    ])('says why it failed when %s, and can be tried again', async (_why, error, message) => {
        havePlaces(dayton);
        await openLan();
        await find('1 Example Plaza');
        failNext('put', '/event-drafts/draft-1/address', error);
        await pickMatch(dayton);
        expect(screen.getByRole('alert')).toHaveTextContent(message);
        expect(screen.getByLabelText('Start date')).toBeDisabled();

        await pickMatch(dayton);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Start date')).toBeEnabled();
    });

    it("doesn't happen when the save before it fails", async () => {
        havePlaces(dayton);
        await openLan();
        await find('1 Example Plaza');
        failSaves(apiError(500, 'down'));
        await pickMatch(dayton);
        expect(picksSent()).toEqual([]);
        expect(screen.getByText(/That match wasn't picked/)).toBeInTheDocument();
    });

    it('is cleared by changing the address, which says to search again', async () => {
        await openLan(lanInDayton);
        expect(screen.getByText('Picked:')).toBeInTheDocument();
        type('Address', '2 Example Plaza');
        expect(screen.queryByText('Picked:')).not.toBeInTheDocument();
        expect(screen.getByText(/Press Find to search again/)).toBeInTheDocument();
        await passSeconds(5);
        expect(savedDraft('draft-1')).toMatchObject({ address: '2 Example Plaza', timezone: NEW_YORK });
        expect(savedDraft('draft-1')).not.toHaveProperty('addressMatch');

        // The API has dropped it for good.
        type('Address', '1 Example Plaza');
        expect(screen.queryByText('Picked:')).not.toBeInTheDocument();
        expectStart('2027-03-05', '19:00');
    });
});

describe("the venue's local time", () => {
    it('stays when a match in another timezone is picked, and the form says so', async () => {
        havePlaces(sanFrancisco);
        await openLan(lanInDayton);
        expectStart('2027-03-05', '19:00');
        await find('1 Example Plaza, San Francisco');
        await pickMatch(sanFrancisco);
        expectStart('2027-03-05', '19:00');
        expect(screen.getByText('Still 7:00 PM, now Pacific time')).toBeInTheDocument();
        expect(savedDraft('draft-1')?.startsAt).toBe('2027-03-06T03:00:00.000Z');

        type('Start time', '20:00');
        expect(screen.queryByText(/^Still/)).not.toBeInTheDocument();
        await passSeconds(5);
        expect(saveBodies().at(-1)).toEqual({ startsAt: '2027-03-06T04:00:00.000Z' });
    });

    it('stays when another timezone is entered by hand, and the form says so', async () => {
        await openLan(lanByHand);
        type('Timezone', 'America/Chicago');
        expectStart('2027-03-05', '19:00');
        expect(screen.getByText('Still 7:00 PM, now Central time')).toBeInTheDocument();
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ startsAt: '2027-03-06T01:00:00.000Z', timezone: 'America/Chicago' }]);
    });

    it.each([
        ['before the clocks go back', '2027-11-06T23:00:00Z', '2027-11-07T02:00:00.000Z'],
        ['after the clocks go back', '2027-11-08T00:00:00Z', '2027-11-08T03:00:00.000Z'],
    ])('stays %s', async (_when, startsAt, movedTo) => {
        havePlaces(sanFrancisco);
        await openLan({ ...lanInDayton, startsAt });
        await find('1 Example Plaza, San Francisco');
        await pickMatch(sanFrancisco);
        expect(screen.getByLabelText('Start time')).toHaveValue('19:00');
        expect(savedDraft('draft-1')?.startsAt).toBe(movedTo);
    });

    it('says when the clocks skip it at the new venue', async () => {
        await openLan({ ...lanByHand, timezone: 'America/Phoenix', startsAt: '2027-03-14T09:30:00Z' });
        expectStart('2027-03-14', '02:30');
        type('Timezone', 'America/Denver');
        expect(
            screen.getByText('Now 3:30 AM, Mountain time: the clocks there skip 2:30 AM that day'),
        ).toBeInTheDocument();
    });
});

describe('switching between a tournament and a LAN', () => {
    it("doesn't take the tournament's timezone for the venue's, and keeps the time typed", async () => {
        havePlaces(sanFrancisco);
        await openLan(savedTournament);
        pick(/LAN/);
        expect(screen.getByLabelText('Start time')).toBeDisabled();
        expectStart('2027-03-05', '19:00');
        expect(screen.getByText(/Your start isn't saved until then/)).toBeInTheDocument();
        await find('1 Example Plaza');
        await pickMatch(sanFrancisco);
        await passSeconds(5);
        expectStart('2027-03-05', '19:00');
        expect(savedDraft('draft-1')).toMatchObject({ startsAt: '2027-03-06T03:00:00.000Z' });
        expect(savedDraft('draft-1')).not.toHaveProperty('timezone');
    });

    it("doesn't take a tournament's game as picked, after a reload", async () => {
        await openLan(savedTournament);
        pick(/LAN/);
        expect(screen.getByLabelText('Game')).toHaveValue('');
        await passSeconds(5);
        expect(savedDraft('draft-1')).not.toHaveProperty('game');
    });

    it("drops the venue's timezone for a tournament, and has it again for a LAN", async () => {
        await openLan({ ...lanInDayton, addressMatch: savedPick(sanFrancisco), startsAt: '2027-03-06T03:00:00Z' });
        pick(/Tournament/);
        expect(screen.getByText('In Eastern Time (America/New_York)')).toBeInTheDocument();
        await passSeconds(5);
        expect(savedDraft('draft-1')).toMatchObject({ startsAt: '2027-03-06T00:00:00.000Z', timezone: NEW_YORK });

        pick(/LAN/);
        expectStart('2027-03-05', '19:00');
        expect(screen.getByText(/in Pacific Time/)).toBeInTheDocument();
        await passSeconds(5);
        expect(savedDraft('draft-1')?.startsAt).toBe('2027-03-06T03:00:00.000Z');
    });
});

describe('coming back', () => {
    it('has the picked match, and saves nothing', async () => {
        inBrowserTimezone(LOS_ANGELES);
        await openLan(lanInDayton);
        expect(screen.getByLabelText('Address')).toHaveValue('1 Example Plaza');
        expect(screen.getByText(dayton.address)).toHaveTextContent('Picked:');
        expect(screen.getByLabelText('Last day')).toHaveValue('2027-03-07');
        expectStart('2027-03-05', '19:00');
        await passSeconds(5);
        expect(savesSent()).toEqual([]);
    });

    it('asks to pick a match for an address that was only typed', async () => {
        await openLan({ ...lanWithoutPlace, address: '1 Example Plaza' });
        expect(screen.getByText('Press Find, then pick the right match.')).toBeInTheDocument();
        expect(screen.getByLabelText('Start date')).toBeDisabled();
    });

    it('has a place entered by hand', async () => {
        await openLan(lanByHand);
        expect(screen.getByLabelText('City')).toHaveValue('Dayton');
        expect(screen.getByLabelText('State')).toHaveValue('OH');
        expect(screen.getByLabelText('Timezone')).toHaveValue(NEW_YORK);
        expectStart('2027-03-05', '19:00');
        // Emptying it doesn't take the fields away.
        type('City', '');
        type('City', 'Dayton 45402');
        await next();
        expect(screen.getByLabelText('City')).toHaveFocus();
        expect(stepTitle()).toBe('Basics');
    });
});
