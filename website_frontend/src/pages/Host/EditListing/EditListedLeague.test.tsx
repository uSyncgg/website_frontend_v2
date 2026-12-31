import { screen } from '@testing-library/react';
import { inBrowserTimezone, check, click, NEW_YORK, pick, type } from 'test/eventFormPage';
import { openListing, save, savedNotice } from 'test/editListingPage';
import { failNext, listingSavesSent, publishRefused } from 'test/fakeEventApi';
import { leagueToEdit } from 'test/ownListings';
import { settleAll } from 'test/settle';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const CANT_MOVE_START = 'This event has started, so only uSync can move its start. Contact uSync support.';
const ENDS_NOW = "This ends your event now. It will show as completed, and you won't be able to edit it any more.";

const byDates = leagueToEdit({
    seasons: [],
    startDate: '2027-04-01',
    endDate: '2027-05-01',
    timezone: 'America/Chicago',
});
const underway = leagueToEdit({
    stage: 'underway',
    startDate: '2027-02-01',
    endDate: '2027-04-01',
    timezone: 'America/Chicago',
    cantMoveStartReason: CANT_MOVE_START,
});
const betweenSeasons = leagueToEdit({
    startDate: '2026-09-01',
    endDate: '2026-12-01',
    timezone: 'America/Chicago',
    betweenSeasons: true,
});

beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2027-03-04T12:00:00Z'));
    inBrowserTimezone(NEW_YORK);
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

const question = () => screen.queryByRole('dialog');

it('starts with the current values, and a start without a time', async () => {
    await openListing({ ...byDates, seasons: ['spring'] });

    expect(screen.getByRole('checkbox', { name: 'Spring' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Fall' })).not.toBeChecked();
    expect(screen.getByLabelText('Start date')).toHaveValue('2027-04-01');
    expect(screen.queryByLabelText('Start time')).toBeNull();
    expect(screen.getByLabelText('Last day')).toHaveValue('2027-05-01');
    expect(screen.getByLabelText('Timezone')).toHaveValue('America/Chicago');
    expect(screen.getByLabelText('Region')).toHaveValue('North America');
    expect(screen.getByRole('radio', { name: 'Collegiate' })).toBeChecked();
    expect(screen.getByLabelText('Team size')).toHaveValue('2v2 - 4v4');
    expect(screen.getByText("Halo. It can't be changed here.")).toBeInTheDocument();
});

it('opens from the dashboard and saves only what changed', async () => {
    const view = await openListing(leagueToEdit());
    await view.goTo('/dashboard?tab=hosting');
    await settleAll();
    await click('link', 'Edit Autumn League');
    await settleAll();

    check('Fall');
    check('Spring');
    type('Region', 'Europe');
    pick(/^High school/);
    type('Team size', '5v5');
    await save();

    expect(listingSavesSent()).toEqual([
        { seasons: ['spring', 'winter'], region: 'Europe', leagueType: 'high_school', teamSize: '5v5' },
    ]);
    expect(savedNotice()).toBeInTheDocument();
});

it('sends its first dates with the timezone they are shown in', async () => {
    await openListing(leagueToEdit());
    expect(screen.getByLabelText('Timezone')).toHaveValue('America/New_York');

    type('Start date', '2027-04-01');
    type('Last day', '2027-05-01');
    await save();

    expect(listingSavesSent()).toEqual([
        { startDate: '2027-04-01', endDate: '2027-05-01', timezone: 'America/New_York' },
    ]);
});

it('reads older dates without a timezone as Eastern, wherever the owner is', async () => {
    inBrowserTimezone('America/Los_Angeles');
    await openListing({ ...byDates, timezone: null });
    expect(screen.getByLabelText('Timezone')).toHaveValue('America/New_York');

    type('Region', 'Europe');
    await save();

    expect(listingSavesSent()).toEqual([{ region: 'Europe' }]);
});

it('can lose its dates once it has seasons', async () => {
    await openListing(byDates);

    check('All year');
    type('Start date', '');
    type('Last day', '');
    await save();

    expect(listingSavesSent()).toEqual([
        { seasons: ['spring', 'summer', 'fall', 'winter'], startDate: null, endDate: null },
    ]);
});

it('shows a problem beside each of its fields', async () => {
    await openListing(leagueToEdit());
    failNext(
        'patch',
        '/events/league',
        publishRefused(
            { field: 'seasons', message: 'Pick the seasons the league runs in, or add its start date.' },
            { field: 'region', message: "Add where the league's players can be from, such as North America." },
        ),
    );

    check('Fall');
    check('Winter');
    type('Region', '');
    await save();

    expect(listingSavesSent()).toEqual([{ seasons: [], region: null }]);
    expect(screen.getByRole('group', { name: 'Seasons' })).toHaveAccessibleDescription(
        'Pick the seasons the league runs in, or add its start date.',
    );
    expect(screen.getByLabelText('Region')).toHaveAccessibleDescription(
        "Add where the league's players can be from, such as North America.",
    );
});

it('refuses dates in years that cannot be right', async () => {
    await openListing(byDates);

    type('Start date', '0027-04-01');
    type('Last day', '0027-05-01');
    await save();

    expect(screen.getByLabelText('Start date')).toHaveAccessibleDescription('Pick a date between 2000 and 2100.');
    expect(screen.getByLabelText('Last day')).toHaveAccessibleDescription('Pick a date between 2000 and 2100.');
    expect(listingSavesSent()).toEqual([]);
});

it("shows an older league's season text, and what replaces it", async () => {
    await openListing(leagueToEdit({ seasons: [], seasonText: 'Every other month' }));

    expect(
        screen.getByText('Your listing says "Every other month". Picking seasons or a start date replaces it.'),
    ).toBeInTheDocument();
});

it('shows its League Parent, which cannot be changed', async () => {
    await openListing(leagueToEdit({ leagueParent: 'parent-1', leagueParentName: 'Halo Leagues' }));

    expect(screen.getByText('Halo Leagues. Only uSync staff can change it.')).toBeInTheDocument();
    expect(screen.queryByLabelText('League Parent')).toBeNull();
});

it('has no League Parent to show outside of one', async () => {
    await openListing(leagueToEdit());

    expect(screen.queryByText('League Parent')).toBeNull();
});

it('can add the fee bullet every league needs, when an older one has none', async () => {
    await openListing(leagueToEdit({ feeDetails: [] }));
    expect(screen.getByText(/A league needs at least one/)).toBeInTheDocument();

    type('Fee bullets', 'Team Fee: $50');
    await save();

    expect(listingSavesSent()).toEqual([{ feeDetails: ['Team Fee: $50'] }]);
});

describe('between seasons', () => {
    it("asks for the next season's dates without showing the last one's", async () => {
        await openListing(betweenSeasons);

        expect(screen.getByLabelText('Start date')).toHaveValue('');
        expect(screen.getByLabelText('Last day')).toHaveValue('');
        expect(
            screen.getByText('Last season is over. To open the next one, add both its start date and its last day.'),
        ).toBeInTheDocument();

        type('Start date', '2027-04-01');
        type('Last day', '2027-06-01');
        await save();
        expect(listingSavesSent()).toEqual([{ startDate: '2027-04-01', endDate: '2027-06-01' }]);
    });

    it.each([
        ['Start date', 'Last day', "Add the next season's last day too."],
        ['Last day', 'Start date', "Add the next season's start date too."],
    ])('does not save a %s alone', async (typed, missing, problem) => {
        await openListing(betweenSeasons);

        type(typed, '2027-04-01');
        await save();

        expect(screen.getByLabelText(missing)).toHaveAccessibleDescription(problem);
        expect(listingSavesSent()).toEqual([]);
    });

    it('can change something else without any dates', async () => {
        await openListing(betweenSeasons);

        type('Region', 'Europe');
        await save();

        expect(listingSavesSent()).toEqual([{ region: 'Europe' }]);
    });

    it('asks before taking its seasons away completes it', async () => {
        await openListing(betweenSeasons);
        check('Fall');
        check('Winter');

        await save();
        expect(question()).toHaveTextContent(ENDS_NOW);
        expect(listingSavesSent()).toEqual([]);

        await click('button', 'Save changes');
        await settleAll();
        expect(listingSavesSent()).toEqual([{ seasons: [] }]);
    });

    it('does not ask when it gets new dates in their place', async () => {
        await openListing(betweenSeasons);
        check('Fall');
        check('Winter');
        type('Start date', '2027-04-01');
        type('Last day', '2027-06-01');

        await save();

        expect(listingSavesSent()).toEqual([{ seasons: [], startDate: '2027-04-01', endDate: '2027-06-01' }]);
    });
});

describe('once underway', () => {
    it('keeps its start and timezone, and says why', async () => {
        await openListing(underway);

        expect(screen.getByLabelText('Start date')).toBeDisabled();
        expect(screen.getByLabelText('Start date')).toHaveAccessibleDescription(CANT_MOVE_START);
        expect(screen.getByLabelText('Timezone')).toBeDisabled();
        expect(screen.getByLabelText('Last day')).toBeEnabled();
    });

    it('does not ask before a season ends early, as the league comes back', async () => {
        await openListing(underway);
        type('Last day', '2027-03-01');

        await save();

        expect(listingSavesSent()).toEqual([{ endDate: '2027-03-01' }]);
    });

    it.each([
        ['an earlier last day', '2027-03-01', '2027-03-01'],
        // It then only runs through the day after it started.
        ['no last day', '', null],
    ])('asks before %s completes one without seasons', async (_, typed, endDate) => {
        await openListing({ ...underway, seasons: [] });
        type('Last day', typed);

        await save();
        expect(question()).toHaveTextContent(ENDS_NOW);
        await click('button', 'Save changes');
        await settleAll();

        expect(listingSavesSent()).toEqual([{ endDate }]);
    });

    it('does not ask while it still runs today', async () => {
        await openListing({ ...underway, seasons: [] });
        type('Last day', '2027-03-04');

        await save();

        expect(listingSavesSent()).toEqual([{ endDate: '2027-03-04' }]);
    });

    it('does not ask when it loses its last day the day after it started', async () => {
        await openListing({ ...underway, seasons: [], startDate: '2027-03-03' });
        type('Last day', '');

        await save();

        expect(listingSavesSent()).toEqual([{ endDate: null }]);
    });
});
