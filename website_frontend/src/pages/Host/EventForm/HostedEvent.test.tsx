import { fireEvent, screen, within } from '@testing-library/react';
import type { DraftFields, SavedDraftFields } from 'services/eventDrafts';
import {
    click,
    next,
    NEW_YORK,
    openForm,
    openStep,
    pick,
    saveBodies,
    setUpEventFormPage,
    stepTitle,
    type,
} from 'test/eventFormPage';
import {
    apiError,
    failNext,
    failPublishing,
    haveDraft,
    havePlaces,
    havePlayers,
    haveProblems,
    hostProfile,
    lookUpsSent,
    offline,
    playerProfile,
    publishesSent,
    savedDraft,
    savesSent,
    signInAs,
} from 'test/fakeEventApi';
import { passSeconds, settle } from 'test/settle';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();

const defaults: SavedDraftFields = {
    format: 'single_elim',
    platform: 'pc_allowed',
    bestOf: 3,
    maxEntrants: 16,
    noShowMinutes: 10,
    signupForm: { playerFields: ['Discord'], questions: [] },
};
const hostedTournament: SavedDraftFields = {
    ...defaults,
    hostProfile: 'hostpub',
    hosting: 'hosted',
    eventType: 'tournament',
    name: 'Friday Cup',
    game: 'call_of_duty',
    teamSize: '4v4',
    startsAt: '2027-03-06T00:00:00Z',
    timezone: NEW_YORK,
    gameTitle: 'black_ops_7',
    gameMode: 'hardpoint',
    ruleset: 'cdl',
    entryFeeCents: 0,
};
const everySetting: SavedDraftFields = {
    ...hostedTournament,
    format: 'double_elim',
    platform: 'console_only',
    bestOf: 5,
    finalBestOf: 7,
    maxEntrants: 32,
    minEntrants: 8,
    noShowMinutes: 20,
    restrictions: ['No snipers'],
    signupForm: {
        playerFields: ['Twitter / X'],
        questions: [{ label: 'Shirt size', type: 'select', options: 'S, M', required: true }],
    },
    prize: 'A trophy',
};

const openAt = async (step: string, form: SavedDraftFields = hostedTournament) => {
    haveDraft('draft-1', form);
    const view = await openForm(`?draft=draft-1&step=${step}`);
    await settle();
    await settle();
    return view;
};
const goToStep = async (name: RegExp) => {
    await openStep(name);
    await settle();
};
const check = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }));
const publish = async () => {
    await click('button', 'Publish');
    await settle();
    await settle();
};
const pickPlayer = async (search: string, username: string) => {
    type('Search players', search);
    await passSeconds(1);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(username) }));
};
const removeButtons = () =>
    screen.getAllByRole('button', { name: /^Don't invite/ }).map((button) => button.getAttribute('aria-label'));
const sent = (): DraftFields => Object.assign({}, ...saveBodies());

it('posts a free hosted tournament, from an empty form to its manage page', async () => {
    havePlayers('Zyphr');
    const view = await openForm();
    pick(/Hosted on uSync/);
    pick(/Tournament/);
    type('Event name', 'Friday Cup');
    type('Team size', '4v4');
    type('Start date', '2027-03-05');
    type('Start time', '19:00');
    await next();

    expect(stepTitle()).toBe('Format');
    type('Which Call of Duty game', 'black_ops_7');
    type('Game mode', 'hardpoint');
    type('Ruleset', 'cdl');
    expect(screen.getByRole('link', { name: /Read the CDL Competitive Settings rules/ })).toHaveAttribute(
        'href',
        'https://cdl.example/rules',
    );
    pick(/Console only/);
    await click('button', 'Add a restriction');
    type('Restriction 1', 'No snipers');
    pick(/Double Elimination/);
    type('Matches are best of', '5');
    check('Finals are a different best of');
    type('Finals best of', '7');
    type('Max teams', '32');
    check('Set a minimum number of teams');
    type('Minimum teams', '8');
    type('No-show timer in minutes (optional)', '20');
    await next();

    expect(stepTitle()).toBe('Details');
    await click('button', 'Discord');
    await click('button', 'Twitter / X');
    await click('button', 'Add a question');
    type('Question', 'Shirt size');
    type('Answer type', 'select');
    type('Dropdown options', 'S, M');
    check('Required');
    await next();

    expect(stepTitle()).toBe('Event admins');
    await pickPlayer('zy', 'Zyphr');
    await next();

    expect(stepTitle()).toBe('Entry fee & prize');
    expect(screen.getByRole('radio', { name: 'Free' })).not.toBeChecked();
    pick(/Free/);
    type('Prize description (optional)', 'A trophy');
    await next();
    await settle();

    expect(stepTitle()).toBe('Review');
    expect(savedDraft('draft-1')).toEqual({
        ...everySetting,
        startsAt: '2027-03-06T00:00:00.000Z',
        admins: ['zyphr'],
    });
    expect(screen.getByText(/Publishing opens registration/)).toBeInTheDocument();
    expect(screen.getByText('Zyphr. Their invites go out when the event is published.')).toBeInTheDocument();
    await publish();

    expect(publishesSent()).toEqual(['/event-drafts/draft-1/publish']);
    expect(view.address()).toBe('/host/events/bracket-1');
});

it('posts a hosted LAN at an address the host picks', async () => {
    havePlaces({
        reference: 'dayton',
        address: '1, Example Plaza, Dayton, Ohio, 45402, United States',
        city: 'Dayton',
        state: 'OH',
        exact: true,
        timezone: NEW_YORK,
    });
    const view = await openForm();
    pick(/Hosted on uSync/);
    pick(/LAN/);
    type('Event name', 'River Brawl');
    type('Game', 'halo');
    type('Team size', '1v1');
    type('Address', '1 Example Plaza');
    await click('button', 'Find');
    fireEvent.click(screen.getByRole('button', { name: /^1, Example Plaza/ }));
    await settle();
    await settle();
    await settle();
    type('Start date', '2027-03-05');
    type('Start time', '19:00');
    await next();

    expect(screen.queryByLabelText(/Which .* game/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Game mode')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Ruleset')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Platform' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Max players')).toHaveValue(16);
    await openStep(/Entry fee/);
    pick(/Free/);
    await goToStep(/Review/);
    expect(savedDraft('draft-1')).toMatchObject({
        ...defaults,
        game: 'halo',
        startsAt: '2027-03-06T00:00:00.000Z',
        addressMatch: { city: 'Dayton' },
    });
    await publish();
    expect(view.address()).toBe('/host/events/bracket-1');
});

describe('Format', () => {
    it("shows and saves today's defaults, though the host changes nothing", async () => {
        await openAt('format', { hosting: 'hosted', eventType: 'tournament', game: 'call_of_duty' });
        expect(screen.getByRole('radio', { name: /Single Elimination/ })).toBeChecked();
        expect(screen.getByRole('radio', { name: 'PC allowed' })).toBeChecked();
        expect(screen.getByLabelText('Matches are best of')).toHaveValue('3');
        expect(screen.getByLabelText('Max teams')).toHaveValue(16);
        expect(screen.getByLabelText('No-show timer in minutes (optional)')).toHaveValue(10);
        await next();
        expect(savedDraft('draft-1')).toMatchObject(defaults);
    });

    it('has everything as it was left, and saves nothing by itself', async () => {
        await openAt('format', everySetting);
        expect(screen.getByLabelText('Which Call of Duty game')).toHaveValue('black_ops_7');
        expect(screen.getByLabelText('Game mode')).toHaveValue('hardpoint');
        expect(screen.getByLabelText('Ruleset')).toHaveValue('cdl');
        expect(screen.getByRole('radio', { name: 'Console only' })).toBeChecked();
        expect(screen.getByLabelText('Restriction 1')).toHaveValue('No snipers');
        expect(screen.getByRole('radio', { name: /Double Elimination/ })).toBeChecked();
        expect(screen.getByLabelText('Matches are best of')).toHaveValue('5');
        expect(screen.getByLabelText('Finals best of')).toHaveValue('7');
        expect(screen.getByLabelText('Max teams')).toHaveValue(32);
        expect(screen.getByLabelText('Minimum teams')).toHaveValue(8);
        expect(screen.getByLabelText('No-show timer in minutes (optional)')).toHaveValue(20);
        await openStep(/Details/);
        expect(screen.getByRole('button', { name: 'Discord' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('button', { name: 'Twitter / X' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByLabelText('Question')).toHaveValue('Shirt size');
        expect(screen.getByLabelText('Dropdown options')).toHaveValue('S, M');
        await openStep(/Entry fee/);
        expect(screen.getByLabelText('Prize description (optional)')).toHaveValue('A trophy');
        await passSeconds(5);
        expect(savesSent()).toEqual([]);
    });

    it('takes no cap and no timer, and still has them after a reload', async () => {
        await openAt('format');
        check('No cap');
        check("Don't use a no-show timer");
        expect(screen.getByLabelText('Max teams')).toBeDisabled();
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ maxEntrants: null, noShowMinutes: null }]);
    });

    it('comes back with no cap and no timer', async () => {
        await openAt('format', { ...hostedTournament, maxEntrants: undefined, noShowMinutes: undefined });
        expect(screen.getByRole('checkbox', { name: 'No cap' })).toBeChecked();
        expect(screen.getByRole('checkbox', { name: "Don't use a no-show timer" })).toBeChecked();
        await passSeconds(5);
        expect(savesSent()).toEqual([]);
    });

    it("explains a limit that can't be saved beside it, and stays on the step", async () => {
        await openAt('format');
        type('Max teams', '1');
        await next();
        expect(stepTitle()).toBe('Format');
        const max = screen.getByLabelText('Max teams');
        expect(max).toHaveFocus();
        expect(max).toHaveAccessibleDescription('Enter a whole number from 2 to 1,024, or tick "No cap".');
    });

    it("drops the finals' best of for a format without a final", async () => {
        await openAt('format', everySetting);
        pick(/Swiss/);
        expect(screen.queryByLabelText('Finals best of')).not.toBeInTheDocument();
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ format: 'swiss', finalBestOf: null }]);
    });

    it("offers a title's own modes and rulesets along with the game's, and has no box for other rules", async () => {
        const options = (label: string) =>
            within(screen.getByLabelText(label))
                .getAllByRole('option')
                .map((option) => option.textContent)
                .slice(1);
        await openAt('format', { hosting: 'hosted', eventType: 'tournament', game: 'call_of_duty' });
        expect(options('Which Call of Duty game')).toEqual(['Black Ops 7', 'Warzone']);
        type('Which Call of Duty game', 'warzone');
        expect(options('Game mode')).toEqual(['Battle Royale']);
        expect(options('Ruleset')).toEqual(['CDL Competitive Settings']);
        type('Which Call of Duty game', 'black_ops_7');
        expect(options('Game mode')).toEqual(['Search and Destroy', 'Hardpoint']);
        expect(options('Ruleset')).toEqual(['CDL Competitive Settings', 'Black Ops 7 Rules']);
        expect(screen.queryByLabelText('Rules')).not.toBeInTheDocument();
    });

    it("drops a title's own ruleset and mode when the title changes", async () => {
        await openAt('format', { ...hostedTournament, ruleset: 'black_ops_7_only' });
        type('Which Call of Duty game', 'warzone');
        expect(screen.getByLabelText('Ruleset')).toHaveValue('');
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ gameTitle: 'warzone', gameMode: null, ruleset: null }]);
    });

    it("drops the old game's picks when the game changes, as the new one may have no field for them", async () => {
        await openAt('basics', { ...hostedTournament, eventType: 'lan' });
        type('Game', 'halo');
        await openStep(/Format/);
        expect(saveBodies()[0]).toMatchObject({ game: 'halo', gameTitle: null, gameMode: null, ruleset: null });
    });

    it('sends the host to Basics for a game first', async () => {
        await openAt('format', { hosting: 'hosted', eventType: 'lan' });
        await click('link', 'Pick the game in Basics');
        expect(stepTitle()).toBe('Basics');
    });
});

it('only asks players for their gamertag, Discord and Twitter / X', async () => {
    await openAt('details');
    expect(screen.getByText('Gamertag (always)')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { pressed: true })).toEqual([screen.getByRole('button', { name: 'Discord' })]);
    expect(screen.getAllByRole('button', { pressed: false })).toEqual([
        screen.getByRole('button', { name: 'Twitter / X' }),
    ]);
});

describe('Event admins', () => {
    it('shows them by name when the host comes back, and lets one whose profile is gone be removed', async () => {
        havePlayers('Zyphr');
        await openAt('admins', { ...hostedTournament, admins: ['gone-1', 'zyphr'] });
        expect(removeButtons()).toEqual(["Don't invite Deleted player", "Don't invite Zyphr"]);

        await click('button', "Don't invite Deleted player");
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ admins: ['zyphr'] }]);
        expect(lookUpsSent()).toEqual(['gone-1', 'zyphr']);
    });

    it("never offers the host's own player profile, and doesn't look up someone just picked", async () => {
        signInAs({ profiles: [hostProfile, playerProfile] });
        havePlayers('Plays', 'Playmaker');
        await openAt('admins');
        type('Search players', 'play');
        await passSeconds(1);
        expect(screen.queryByRole('button', { name: /Plays/ })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Playmaker/ }));
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ admins: ['playmaker'] }]);
        expect(lookUpsSent()).toEqual([]);
    });

    it('takes up to 10', async () => {
        const names = Array.from({ length: 10 }, (_, index) => `Player${index}`);
        havePlayers(...names);
        await openAt('admins', { ...hostedTournament, admins: names.map((name) => name.toLowerCase()) });
        expect(screen.queryByLabelText('Search players')).not.toBeInTheDocument();
        await click('button', "Don't invite Player3");
        expect(screen.getByLabelText('Search players')).toBeInTheDocument();
    });

    it("keeps the pick when its name can't be loaded, and tries again", async () => {
        havePlayers('Zyphr');
        failNext('get', '/users/profiles/zyphr', offline);
        await openAt('admins', { ...hostedTournament, admins: ['zyphr'] });
        expect(removeButtons()).toEqual(["Don't invite Unknown player"]);
        await click('button', 'Try again');
        expect(removeButtons()).toEqual(["Don't invite Zyphr"]);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('names the one there is a problem with, and links to them', async () => {
        havePlayers('Playpub');
        haveProblems(() => ({
            errors: [
                { field: 'admins.playpub', message: 'You already run this event.' },
                { field: 'admins.gone-1', message: 'Player not found.' },
            ],
        }));
        await openAt('review', { ...hostedTournament, admins: ['playpub', 'gone-1'] });
        expect(screen.getByRole('link', { name: 'Deleted player: Player not found.' })).toBeInTheDocument();
        await click('link', 'Playpub: You already run this event.');
        expect(stepTitle()).toBe('Event admins');
        expect(screen.getByRole('group', { name: 'Event admins (optional)' })).toHaveFocus();
    });
});

describe('switching between hosted and listed', () => {
    it('keeps every field through a reload on each side', async () => {
        const complete: SavedDraftFields = { ...everySetting, admins: ['zyphr'], description: 'Bring a controller.' };
        havePlayers('Zyphr');
        const first = await openAt('basics', complete);
        pick(/Listed on uSync/);
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ hosting: 'listed' }]);
        first.unmount();

        await openForm('?draft=draft-1');
        pick(/Hosted on uSync/);
        await passSeconds(5);
        expect(savedDraft('draft-1')).toEqual(complete);
    });

    it("keeps the listed event's link, prize and best of, typed just before the switch", async () => {
        await openAt('basics', { hosting: 'listed', eventType: 'tournament', game: 'call_of_duty', bestOf: 3 });
        type('Link to your event', 'https://example.gg/new');
        pick(/Hosted on uSync/);
        pick(/Listed on uSync/);
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ hostProfile: 'hostpub' }, { externalUrl: 'https://example.gg/new' }]);
    });

    it('leaves the best of of a listed event for the host to pick', async () => {
        await openAt('basics');
        pick(/Listed on uSync/);
        await openStep(/Details/);
        expect(screen.getByLabelText('Matches are best of')).toHaveValue('');
        expect(savedDraft('draft-1')).not.toHaveProperty('bestOf');
    });

    it("clears a convention's type and says why, until another is picked", async () => {
        await openAt('basics', { hosting: 'listed', eventType: 'convention', name: 'GameCon' });
        pick(/Hosted on uSync/);
        expect(screen.getByText(/uSync can't host a convention/)).toBeInTheDocument();
        expect(screen.queryByRole('radio', { name: /Convention/ })).not.toBeInTheDocument();
        await passSeconds(5);
        expect(sent()).toMatchObject({ hosting: 'hosted', eventType: null });

        await openStep(/Format/);
        await openStep(/Basics/);
        expect(screen.getByText(/uSync can't host a convention/)).toBeInTheDocument();
        pick(/LAN/);
        expect(screen.queryByText(/uSync can't host a convention/)).not.toBeInTheDocument();
    });
});

describe('Review', () => {
    it('shows everything a hosted event has', async () => {
        await openAt('review', everySetting);
        const values = screen.getAllByRole('definition');
        const entered = screen
            .getAllByRole('term')
            .map((term, index) => `${term.textContent}: ${values[index].textContent}`);
        expect(entered).toEqual([
            'Posted by: HostCo',
            'Hosting: Hosted on uSync',
            'Type: Tournament',
            'Name: Friday Cup',
            'Game: Call of Duty',
            'Team size: 4v4',
            'Starts: Friday, March 5, 2027 at 7:00 PM, Eastern Time (America/New_York)',
            'Game title: Black Ops 7',
            'Game mode: Hardpoint',
            'Ruleset: CDL Competitive Settings',
            'Platform: Console only',
            'Restrictions: No snipers',
            'Format: Double Elimination',
            'Best of: 5 (finals best of 7)',
            'Max teams: 32',
            'Min teams: 8',
            'No-show timer: 20 minutes',
            'Description: Not added yet',
            "Banner Image: uSync's default",
            "Header Image: uSync's default",
            'Sign-up form: Gamertag, Twitter / X, Shirt size',
            'Event admins: None',
            'Entry fee: Free',
            'Prize: A trophy',
        ]);
    });

    it('links each problem to its field on the Format step', async () => {
        const fields: [string, string][] = [
            ['gameTitle', 'Which Call of Duty game'],
            ['gameMode', 'Game mode'],
            ['ruleset', 'Ruleset'],
            ['format', 'Single Elimination'],
            ['minEntrants', 'Minimum teams'],
        ];
        haveProblems(() => ({ errors: fields.map(([field]) => ({ field, message: `Fix ${field}.` })) }));
        await openAt('review', { ...hostedTournament, minEntrants: 20 });
        for (const [field, label] of fields) {
            await click('link', `Fix ${field}.`);
            expect(stepTitle()).toBe('Format');
            expect(screen.getByLabelText(new RegExp(`^${label}`))).toHaveFocus();
            await goToStep(/Review/);
        }
    });

    it('links to turning bracket hosting on when that is why it was refused', async () => {
        signInAs({ profiles: [{ ...hostProfile, bracket_hosting: false }] });
        haveProblems(() => ({ refusals: ['Bracket hosting is turned off for this profile.'] }));
        await openAt('review');
        expect(screen.getByRole('link', { name: 'Turn on bracket hosting' })).toHaveAttribute(
            'href',
            '/settings/profile/host',
        );
        await publish();
        expect(screen.getByRole('alert')).toHaveTextContent('Bracket hosting is turned off for this profile.');
        expect(savedDraft('draft-1')).toEqual(hostedTournament);
    });

    it("doesn't blame bracket hosting for another refusal", async () => {
        haveProblems(() => ({ refusals: ['You already have 20 events.'] }));
        await openAt('review');
        expect(screen.queryByRole('link', { name: 'Turn on bracket hosting' })).not.toBeInTheDocument();
    });

    it('stays when publishing is refused, with the Draft Event as it was', async () => {
        const view = await openAt('review');
        failPublishing(apiError(409, 'Your wallet is frozen.'));
        await publish();
        expect(screen.getByRole('alert')).toHaveTextContent('Your wallet is frozen.');
        expect(view.address()).toContain('step=review');
        expect(savedDraft('draft-1')).toEqual(hostedTournament);
    });
});
