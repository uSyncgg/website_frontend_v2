import { screen } from '@testing-library/react';
import type { SavedDraftFields } from 'services/eventDrafts';
import {
    click,
    inBrowserTimezone,
    next,
    NEW_YORK,
    openForm,
    openStep,
    pick,
    savedTournament,
    setUpEventFormPage,
    stepTitle,
    type,
} from 'test/eventFormPage';
import { haveDraft, haveUnknownTimezones, publishesSent, savedDraft } from 'test/fakeEventApi';
import { passSeconds, settle } from 'test/settle';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();

const INDIANAPOLIS = 'America/Indianapolis';
const REFUSED = 'Pick a timezone, such as America/New_York.';
const withoutStart: SavedDraftFields = {
    ...savedTournament,
    startsAt: undefined,
    timezone: undefined,
    entryFeeCents: 0,
};

const typeStart = () => {
    type('Start date', '2027-03-05');
    type('Start time', '19:00');
};
const open = async () => {
    haveDraft('draft-1', withoutStart);
    await openForm('?draft=draft-1');
};

it.each([
    [INDIANAPOLIS, 'Eastern Time', '2027-03-06T00:00:00.000Z'],
    ['Asia/Calcutta', 'India Standard Time', '2027-03-05T13:30:00.000Z'],
])("takes a browser's older name for its timezone: %s", async (timezone, name, startsAt) => {
    inBrowserTimezone(timezone);
    await open();
    expect(screen.getByText(`In ${name} (${timezone})`)).toBeInTheDocument();
    expect(screen.queryByLabelText('Timezone')).not.toBeInTheDocument();
    typeStart();
    await passSeconds(5);
    expect(savedDraft('draft-1')).toMatchObject({ startsAt, timezone });
    expect(screen.queryByLabelText('Timezone')).not.toBeInTheDocument();
});

describe("a tournament in a timezone the API doesn't know", () => {
    beforeEach(() => {
        inBrowserTimezone(INDIANAPOLIS);
        haveUnknownTimezones(INDIANAPOLIS);
    });

    it('says so beside a choice of timezones, and is published in the one picked', async () => {
        await open();
        typeStart();
        await next();
        expect(stepTitle()).toBe('Basics');
        const timezone = screen.getByLabelText('Timezone');
        expect(timezone).toHaveValue(INDIANAPOLIS);
        expect(timezone).toHaveAccessibleDescription(REFUSED);
        expect(timezone).toHaveFocus();

        type('Timezone', 'America/Chicago');
        expect(timezone).toBeInTheDocument();
        expect(timezone).toBeValid();
        expect(screen.getByLabelText('Start time')).toHaveValue('19:00');
        await next();
        expect(savedDraft('draft-1')).toMatchObject({
            startsAt: '2027-03-06T01:00:00.000Z',
            timezone: 'America/Chicago',
        });
        await openStep(/Review/);
        await settle();
        await click('button', 'Publish');
        await settle();
        expect(publishesSent()).toHaveLength(1);
    });

    it('is linked to from Review', async () => {
        await open();
        typeStart();
        await openStep(/Review/);
        await click('link', REFUSED);
        expect(screen.getByLabelText('Timezone')).toHaveFocus();
    });

    it("doesn't ask a LAN, whose timezone is its venue's", async () => {
        await open();
        typeStart();
        await passSeconds(5);
        pick(/LAN/);
        await next();
        expect(stepTitle()).toBe('Details');
        expect(savedDraft('draft-1')?.timezone).not.toBe(NEW_YORK);
    });
});
