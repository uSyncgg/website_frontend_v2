import { act, fireEvent, screen, within } from '@testing-library/react';
import type { SavedDraftFields } from 'services/eventDrafts';
import {
    click,
    next,
    openForm,
    openStep,
    pick,
    saveBodies,
    savedTournament,
    setUpEventFormPage,
    stepLinks,
    stepTitle,
    type,
} from 'test/eventFormPage';
import {
    apiError,
    deleteDraft,
    failNext,
    failPublishing,
    failSaves,
    haveDraft,
    haveProblems,
    holdSaves,
    offline,
    publishRefused,
    publishesSent,
    savedDraft,
    savesSent,
} from 'test/fakeEventApi';
import { passSeconds, settle } from 'test/settle';
import { EVENT_FORM_PATH } from 'utils/eventFormUrl';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();

const completeTournament: SavedDraftFields = {
    ...savedTournament,
    description: 'Double elimination.',
    bestOf: 3,
    gameTitle: 'black_ops_7',
    gameMode: 'hardpoint',
    platform: 'console_only',
    regions: ['NA', 'EU'],
    skills: ['Novice'],
    entryFeeCents: 8125,
    prizeCents: 50_000,
    prizeBasis: 'entrant_based',
};
const MISSING: [keyof SavedDraftFields, string][] = [
    ['name', 'Give the event a name.'],
    ['teamSize', 'Pick a team size.'],
    ['gameTitle', 'Pick which Call of Duty game.'],
    ['bestOf', 'Pick a best of.'],
    ['regions', 'Pick at least one region.'],
    ['skills', 'Add at least one skill level.'],
    ['entryFeeCents', "Add the entry fee per player, or 0 if it's free."],
];
// Enough of the API's own checks to go from missing fields to none.
const missingFields = (form: SavedDraftFields) => ({
    errors: MISSING.filter(([field]) => form[field] === undefined).map(([field, message]) => ({ field, message })),
});

const openAt = async (step: string, form: SavedDraftFields = completeTournament) => {
    haveDraft('draft-1', form);
    const view = await openForm(`?draft=draft-1&step=${step}`);
    await settle();
    return view;
};
const check = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }));
const expectChecked = (...names: string[]) =>
    expect(screen.queryAllByRole('checkbox', { checked: true })).toEqual(
        names.map((name) => screen.getByRole('checkbox', { name })),
    );
const goTo = async (link: string) => {
    await click('link', link);
    await settle();
};
const publish = async () => {
    await click('button', 'Publish');
    await settle();
    await settle();
};
const unfinishedSteps = () =>
    within(stepLinks())
        .queryAllByRole('link', { name: /unfinished/ })
        .map((link) => link.textContent?.replace(/^\d | \(unfinished\)$/g, ''));

it('posts a listed tournament, from an empty form to the dashboard', async () => {
    haveProblems(missingFields);
    const view = await openForm();
    pick(/Listed on uSync/);
    pick(/Tournament/);
    type('Event name', 'Friday Cup');
    type('Link to your event', 'https://example.gg/friday-cup');
    type('Team size', '4v4');
    type('Start date', '2027-03-05');
    type('Start time', '19:00');
    await next();

    expect(stepTitle()).toBe('Details');
    type('Description', 'Double elimination.');
    type('Which Call of Duty game', 'black_ops_7');
    type('Game mode (optional)', 'hardpoint');
    type('Matches are best of', '3');
    check('North America');
    check('Europe');
    pick(/Console only/);
    check('Novice');
    await next();

    expect(stepTitle()).toBe('Entry fee & prize');
    pick(/Paid/);
    type('Entry fee per player', '81.25');
    pick(/Based on entrants/);
    type('Prize pool', '500');
    await next();
    await settle();

    expect(stepTitle()).toBe('Review');
    expect(savedDraft('draft-1')).toEqual({
        ...completeTournament,
        startsAt: '2027-03-06T00:00:00.000Z',
        endDate: undefined,
    });
    expect(screen.getByText('Nothing is missing. Your event is ready to publish.')).toBeInTheDocument();
    await publish();

    expect(publishesSent()).toEqual(['/event-drafts/draft-1/publish']);
    expect(view.address()).toBe('/dashboard?tab=hosting');
    expect(screen.getByText(/is live\./)).toHaveTextContent('Friday Cup is live.');

    await click('button', 'Dismiss');
    expect(screen.queryByText(/is live\./)).not.toBeInTheDocument();
});

describe('Details', () => {
    it('picks nothing for the host', async () => {
        await openAt('details', savedTournament);
        ['Description', 'Which Call of Duty game', 'Game mode (optional)', 'Matches are best of'].forEach((label) =>
            expect(screen.getByLabelText(label)).toHaveValue(''),
        );
        expectChecked();
        screen.getAllByRole('radio').forEach((choice) => expect(choice).not.toBeChecked());
    });

    it('has everything as it was left', async () => {
        await openAt('details');
        expect(screen.getByLabelText('Description')).toHaveValue('Double elimination.');
        expect(screen.getByLabelText('Which Call of Duty game')).toHaveValue('black_ops_7');
        expect(screen.getByLabelText('Game mode (optional)')).toHaveValue('hardpoint');
        expect(screen.getByLabelText('Matches are best of')).toHaveValue('3');
        expectChecked('North America', 'Europe', 'Novice');
        expect(screen.getByRole('radio', { name: 'Console only' })).toBeChecked();
        await passSeconds(5);
        expect(savesSent()).toEqual([]);
    });

    it('takes a description of up to 5,000 characters', async () => {
        await openAt('details');
        expect(screen.getByLabelText('Description')).toHaveAttribute('maxlength', '5000');
        expect(screen.getByText(/19 of 5,000 characters/)).toBeInTheDocument();
    });

    it('selects all six skill levels at once, and none', async () => {
        await openAt('details');
        check('All skill levels');
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ skills: ['Novice', 'Amateur', 'Expert', 'Agent', 'Master', 'Challenger'] }]);

        check('Expert');
        expect(screen.getByRole('checkbox', { name: 'All skill levels' })).not.toBeChecked();
        check('Expert');
        expect(screen.getByRole('checkbox', { name: 'All skill levels' })).toBeChecked();
        check('All skill levels');
        await passSeconds(5);
        expect(saveBodies().at(-1)).toEqual({ skills: null });
    });

    it('never combines all regions with another one', async () => {
        await openAt('details');
        check('All regions');
        expectChecked('All regions', 'Novice');
        await passSeconds(5);
        check('Oceania');
        expectChecked('Oceania', 'Novice');
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ regions: ['ALL'] }, { regions: ['OCE'] }]);
    });

    it("drops the game mode when the new game doesn't have it", async () => {
        await openAt('details');
        type('Which Call of Duty game', 'warzone');
        expect(screen.getByLabelText('Game mode (optional)')).toHaveValue('');
        expect(screen.queryByRole('option', { name: 'Hardpoint' })).not.toBeInTheDocument();
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ gameTitle: 'warzone', gameMode: null }]);
    });
});

describe('Entry fee & prize', () => {
    it('has the host pick free or paid, and says who handles the money', async () => {
        await openAt('entry-fee', savedTournament);
        screen.getAllByRole('radio').forEach((choice) => expect(choice).not.toBeChecked());
        expect(screen.queryByLabelText('Entry fee per player')).not.toBeInTheDocument();
        expect(
            screen.getByText("You collect entry fees and pay the prize yourself. uSync doesn't handle this money."),
        ).toBeInTheDocument();

        pick(/Free/);
        pick(/None/);
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ entryFeeCents: 0, prizeCents: 0 }]);
    });

    it('shows the total per team as the fee is typed', async () => {
        await openAt('entry-fee', savedTournament);
        pick(/Paid/);
        type('Entry fee per player', '25');
        expect(screen.getByText('$25 per player · $100 per team')).toBeInTheDocument();
        type('Entry fee per player', '81.25');
        expect(screen.getByText('$81.25 per player · $325 per team')).toBeInTheDocument();
    });

    it('has no team total for a solo tournament', async () => {
        await openAt('entry-fee', { ...completeTournament, teamSize: '1v1' });
        expect(screen.getByText('$81.25 per player')).toBeInTheDocument();
    });

    it("explains an amount that can't be saved beside it, and stays on the step", async () => {
        await openAt('entry-fee');
        type('Entry fee per player', 'ten');
        await next();
        expect(stepTitle()).toBe('Entry fee & prize');
        const fee = screen.getByLabelText('Entry fee per player');
        expect(fee).toHaveFocus();
        expect(fee).toHaveAccessibleDescription('Enter an amount in dollars, like 25 or 25.50.');
    });
});

describe('Review', () => {
    it('shows everything entered, and that publishing makes it live at once', async () => {
        await openAt('review');
        const values = screen.getAllByRole('definition');
        const entered = screen
            .getAllByRole('term')
            .map((term, index) => `${term.textContent}: ${values[index].textContent}`);
        expect(entered).toEqual([
            'Posted by: HostCo',
            'Hosting: Listed on uSync',
            'Type: Tournament',
            'Name: Friday Cup',
            'Link: https://example.gg/friday-cup',
            'Game: Call of Duty',
            'Team size: 4v4',
            'Starts: Friday, March 5, 2027 at 7:00 PM, Eastern Time (America/New_York)',
            'Last day: Sunday, March 7, 2027',
            'Description: Double elimination.',
            "Banner Image: uSync's default",
            "Header Image: uSync's default",
            'Game title: Black Ops 7',
            'Game mode: Hardpoint',
            'Best of: 3',
            'Regions: North America, Europe',
            'Platform: Console only',
            'Skill levels: Novice',
            'Entry fee: $81.25 per player · $325 per team',
            'Prize: $500, based on entrants',
        ]);
        expect(screen.getByText(/A listed event goes live at once/)).toBeInTheDocument();
    });

    it('lists every problem with a link to its field, and marks the steps they are on', async () => {
        haveProblems(missingFields);
        await openAt('review', { hosting: 'listed', eventType: 'tournament', name: 'Friday Cup' });
        expect(unfinishedSteps()).toEqual(['Basics', 'Details', 'Entry fee & prize']);

        const fields = [
            ['Pick a team size.', 'Team size'],
            ['Pick which Call of Duty game.', 'Which Call of Duty game'],
            ['Pick a best of.', 'Matches are best of'],
            ['Pick at least one region.', 'All regions'],
            ['Add at least one skill level.', 'All skill levels'],
            ["Add the entry fee per player, or 0 if it's free.", 'Free'],
        ];
        for (const [message, label] of fields) {
            await goTo(message);
            expect(screen.getByLabelText(label)).toHaveFocus();
            await openStep(/Review/);
            await settle();
        }
    });

    it('lists both problems of a field that has two, and one about no field on a step', async () => {
        haveProblems(() => ({
            errors: [
                { field: 'timezone', message: 'Pick the timezone the last day is in.' },
                { field: 'entryFeeCents', message: 'First problem.' },
                { field: 'entryFeeCents', message: 'Second problem.' },
                { field: 'somethingNew', message: 'Not on any step.' },
            ],
            refusals: ['You already have 20 events.'],
        }));
        await openAt('review');
        expect(screen.getByRole('link', { name: 'First problem.' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Second problem.' })).toBeInTheDocument();
        expect(screen.getByText('Not on any step.')).toBeInTheDocument();
        expect(screen.getByText('You already have 20 events.')).toBeInTheDocument();

        await goTo('Pick the timezone the last day is in.');
        expect(screen.getByLabelText('Start date')).toHaveFocus();
    });

    it('checks again as the host moves on, and unmarks a step once it is finished', async () => {
        haveProblems(missingFields);
        await openAt('entry-fee', { ...completeTournament, entryFeeCents: undefined });
        expect(unfinishedSteps()).toEqual(['Entry fee & prize']);
        pick(/Free/);
        await next();
        await settle();
        expect(unfinishedSteps()).toEqual([]);
        expect(screen.getByText('Nothing is missing. Your event is ready to publish.')).toBeInTheDocument();
    });

    it("lists a value that couldn't be saved instead of what the API says about the old one", async () => {
        haveProblems(() => ({ errors: [{ field: 'externalUrl', message: 'About the saved link.' }] }));
        await openAt('basics');
        type('Link to your event', 'nope');
        await openStep(/Review/);
        await settle();
        expect(screen.queryByText('About the saved link.')).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Enter a full link/ })).toBeInTheDocument();

        await publish();
        expect(publishesSent()).toEqual([]);
        expect(screen.getByRole('alert')).toHaveTextContent("Your event wasn't published.");
    });

    it('says when checking failed, and checks again', async () => {
        failNext('get', '/event-drafts/draft-1/problems', offline);
        await openAt('review');
        expect(screen.getByRole('alert')).toHaveTextContent("We couldn't check your event");
        await click('button', 'Check again');
        await settle();
        expect(screen.getByText('Nothing is missing. Your event is ready to publish.')).toBeInTheDocument();
    });
});

describe('publishing', () => {
    it('makes one event when pressed twice', async () => {
        const view = await openAt('review');
        const release = holdSaves();
        const button = screen.getByRole('button', { name: 'Publish' });
        fireEvent.click(button);
        fireEvent.click(button);
        await settle();
        expect(screen.getByRole('button', { name: 'Publishing…' })).toBeDisabled();
        await act(async () => release());
        await settle();
        expect(publishesSent()).toHaveLength(1);
        expect(view.address()).toBe('/dashboard?tab=hosting');
    });

    it('shows a name refused by moderation until the name is changed, and keeps the Draft Event', async () => {
        await openAt('review');
        failPublishing(publishRefused({ field: 'name', message: "That event name isn't allowed." }));
        await publish();

        expect(screen.getByRole('alert')).toHaveTextContent("Your event wasn't published.");
        expect(savedDraft('draft-1')).toEqual(completeTournament);
        expect(unfinishedSteps()).toEqual(['Basics']);

        // Checking can't find this one, so going to the field mustn't lose it.
        await goTo("That event name isn't allowed.");
        expect(screen.getByLabelText('Event name')).toHaveFocus();
        expect(unfinishedSteps()).toEqual(['Basics']);

        type('Event name', 'Saturday Cup');
        await openStep(/Review/);
        await settle();
        expect(unfinishedSteps()).toEqual([]);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        await publish();
        expect(screen.getByText(/is live\./)).toHaveTextContent('Saturday Cup is live.');
    });

    it('shows a refusal about no field, along with the problems it hid', async () => {
        await openAt('review');
        haveProblems(() => ({
            errors: [{ field: 'startsAt', message: 'This start time has already passed. Pick a later one.' }],
            refusals: ['You already have 20 events.'],
        }));
        await publish();
        expect(screen.getByRole('alert')).toHaveTextContent("Your event wasn't published. You already have 20 events.");
        expect(screen.getByRole('link', { name: /already passed/ })).toBeInTheDocument();
        expect(savedDraft('draft-1')).toEqual(completeTournament);
    });

    it("says it can't tell when there's no answer, and that trying again is safe", async () => {
        await openAt('review');
        failPublishing(offline);
        await publish();
        expect(screen.getByRole('alert')).toHaveTextContent("it won't be posted twice");

        // It had been published after all.
        deleteDraft('draft-1');
        await publish();
        expect(screen.getByRole('alert')).toHaveTextContent('It may already be published');
    });

    it("doesn't publish when the latest edits can't be saved first", async () => {
        await openAt('basics');
        failSaves(apiError(500, 'down'), apiError(500, 'down'), apiError(500, 'down'));
        type('Event name', 'Saturday Cup');
        await openStep(/Review/);
        await settle();
        await publish();
        expect(publishesSent()).toEqual([]);
        expect(screen.getByText(/have to be saved first/)).toBeInTheDocument();
    });

    it('creates the Draft Event first when nothing was saved yet', async () => {
        haveProblems(missingFields);
        const view = await openForm();
        type('Event name', 'Friday Cup');
        await openStep(/Review/);
        expect(screen.getByText("We'll check for anything missing when you publish.")).toBeInTheDocument();
        await publish();
        expect(savedDraft('draft-1')?.name).toBe('Friday Cup');
        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1&step=review`);
        expect(screen.getByRole('link', { name: 'Pick a team size.' })).toBeInTheDocument();
    });
});
