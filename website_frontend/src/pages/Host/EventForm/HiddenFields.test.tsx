import { fireEvent, screen } from '@testing-library/react';
import type { SavedDraftFields } from 'services/eventDrafts';
import {
    click,
    next,
    NEW_YORK,
    openStep,
    pick,
    savedTournament,
    setUpEventFormPage,
    stepTitle,
    type,
    openAt,
    check,
    publish,
} from 'test/eventFormPage';
import {
    failNext,
    failPublishing,
    failSaves,
    fieldRefused,
    havePlaces,
    offline,
    publishesSent,
    publishRefused,
    savedDraft,
} from 'test/fakeEventApi';
import { passSeconds, settle, settleAll } from 'test/settle';

// A problem the host can neither see nor fix would keep them from publishing for good.

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();

const freeTournament: SavedDraftFields = { ...savedTournament, endDate: undefined, entryFeeCents: 0 };
const lanByHand: SavedDraftFields = {
    hostProfile: 'hostpub',
    hosting: 'listed',
    eventType: 'lan',
    name: 'River Brawl',
    game: 'halo',
    teamSize: '4v4',
    address: 'The old mill',
    city: 'Dayton',
    state: 'OH',
    timezone: NEW_YORK,
    startsAt: '2027-03-06T00:00:00Z',
    endDate: '2027-03-07',
    entryFeeCents: 0,
};

const reviewAndPublish = async () => {
    await openStep(/Review/);
    await settleAll();
    await publish();
};

it("doesn't ask a hosted tournament for the last day it was going to have while it was listed", async () => {
    await openAt('basics', freeTournament);
    check('Does it run more than one day?');
    await openStep(/Details/);
    await openStep(/Basics/);
    pick(/Hosted on uSync/);
    await reviewAndPublish();
    expect(publishesSent()).toHaveLength(1);
});

it("doesn't stop a hosted LAN over the year of a last day mistyped while it was listed", async () => {
    await openAt('basics', lanByHand);
    type('Last day', '0202-03-07');
    pick(/Hosted on uSync/);
    await next();
    expect(stepTitle()).toBe('Format');
    await reviewAndPublish();
    expect(publishesSent()).toHaveLength(1);
});

it.each([
    ['half a start', 'Start time', ''],
    ['a mistyped year', 'Start date', '0202-03-05'],
])("doesn't mention %s of a convention once switching to hosted takes its type", async (_what, label, value) => {
    await openAt('basics', { ...lanByHand, eventType: 'convention', game: undefined, teamSize: undefined });
    type(label, value);
    await openStep(/Details/);
    await openStep(/Basics/);
    pick(/Hosted on uSync/);
    await next();
    expect(stepTitle()).toBe('Format');
    await openStep(/Review/);
    expect(screen.queryByRole('link', { name: /Add a start time|Pick a date between/ })).not.toBeInTheDocument();

    await openStep(/Basics/);
    pick(/LAN/);
    expect(screen.getByLabelText(label)).toHaveValue(value);
});

it('forgets a wrong city entered by hand once a match is picked, even if the address changes after', async () => {
    havePlaces({
        reference: 'dayton',
        address: '1, Example Plaza, Dayton, Ohio, 45402, United States',
        city: 'Dayton',
        state: 'OH',
        exact: true,
        timezone: NEW_YORK,
    });
    await openAt('basics', { ...lanByHand, city: undefined });
    type('City', 'Dayton 45402');
    type('Address', '1 Example Plaza');
    await click('button', 'Find');
    fireEvent.click(screen.getByRole('button', { name: /^1, Example Plaza/ }));
    await settleAll();
    type('Address', '2 Example Plaza');
    expect(screen.queryByLabelText('City')).not.toBeInTheDocument();
    await next();
    expect(stepTitle()).toBe('Details');
});

it("doesn't stop a hosted event over a listed event's link the API refused", async () => {
    await openAt('basics', freeTournament);
    failSaves(fieldRefused('externalUrl', 'Use another link.'));
    type('Link to your event', 'https://example.gg/refused');
    await passSeconds(5);
    expect(screen.getByLabelText('Link to your event')).toHaveAccessibleDescription('Use another link.');
    pick(/Hosted on uSync/);
    await reviewAndPublish();
    expect(publishesSent()).toHaveLength(1);
});

it("drops what publishing said about a listed event's field once the event is hosted", async () => {
    await openAt('review', freeTournament);
    failPublishing(publishRefused({ field: 'regions', message: 'Pick at least one region.' }));
    await publish();
    expect(screen.getByRole('link', { name: 'Pick at least one region.' })).toBeInTheDocument();

    await openStep(/Basics/);
    failNext('get', '/event-drafts/draft-1/problems', offline);
    pick(/Hosted on uSync/);
    await openStep(/Review/);
    await settle();
    expect(screen.queryByText('Pick at least one region.')).not.toBeInTheDocument();
    expect(savedDraft('draft-1')?.hosting).toBe('hosted');
});
