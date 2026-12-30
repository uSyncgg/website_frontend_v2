import { act, fireEvent, screen } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import {
    apiError,
    deleteDraft,
    failSaves,
    fieldRefused,
    haveDraft,
    holdSaves,
    hostProfile,
    offline,
    playerProfile,
    savedDraft,
    savesSent,
    signInAs,
} from 'test/fakeEventApi';
import { refreshLoginToken } from 'test/fakeLogin';
import { renderPages } from 'test/renderPages';
import { passSeconds, settle } from 'test/settle';
import { EVENT_FORM_PATH } from 'utils/eventFormUrl';
import { EventFormPage } from './EventFormPage';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const NEW_YORK = 'America/New_York';
const LINK_REASON = 'Enter a full link that starts with https://.';

// The machine running the tests can be anywhere.
const inBrowserTimezone = (timezone: string) => {
    const options = new Intl.DateTimeFormat('en-US', { timeZone: timezone }).resolvedOptions();
    jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue(options);
};

beforeEach(() => {
    jest.useFakeTimers();
    inBrowserTimezone(NEW_YORK);
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

const openForm = async (search = '') => {
    const view = renderPages(
        <CurrentUserProvider>
            <Link to="/lans">LANs</Link>
            <Routes>
                <Route path={EVENT_FORM_PATH} element={<EventFormPage />} />
                <Route path="*" element={<p>Another page</p>} />
            </Routes>
        </CurrentUserProvider>,
        ['/', `${EVENT_FORM_PATH}${search}`],
    );
    // The account, then the Draft Event.
    await settle();
    await settle();
    await settle();
    return view;
};

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const pick = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
const click = async (role: 'button' | 'link', name: string) => {
    fireEvent.click(screen.getByRole(role, { name }));
    await settle();
};
const next = () => click('button', 'Next');
const openStep = async (name: RegExp) => {
    fireEvent.click(screen.getByRole('link', { name }));
    await settle();
};
const stepTitle = () => screen.getByRole('heading', { level: 2 }).textContent;
const saveBodies = () => savesSent().map(({ body }) => body);

const savedTournament = {
    hostProfile: 'hostpub',
    hosting: 'listed',
    eventType: 'tournament',
    name: 'Friday Cup',
    externalUrl: 'https://example.gg/friday-cup',
    game: 'call_of_duty',
    teamSize: '4v4',
    startsAt: '2027-03-06T00:00:00Z',
    timezone: NEW_YORK,
    endDate: '2027-03-07',
} as const;
const openSaved = (search = '') => {
    haveDraft('draft-1', savedTournament);
    return openForm(`?draft=draft-1${search}`);
};

describe('starting an event', () => {
    it('takes a listed tournament from an empty form to a Draft Event', async () => {
        const view = await openForm();
        expect(screen.getByText('Nothing is saved until you press Next.')).toBeInTheDocument();

        pick(/Listed on uSync/);
        pick(/Tournament/);
        type('Event name', 'Friday Cup');
        type('Link to your event', 'https://example.gg/friday-cup');
        type('Team size', '4v4');
        type('Start date', '2027-03-05');
        type('Start time', '19:00');
        fireEvent.click(screen.getByRole('checkbox', { name: 'Does it run more than one day?' }));
        type('Last day', '2027-03-07');
        await passSeconds(10);
        expect(savesSent()).toEqual([]);

        await next();

        expect(savesSent()).toEqual([
            {
                method: 'post',
                path: '/event-drafts',
                body: { ...savedTournament, startsAt: '2027-03-06T00:00:00.000Z' },
            },
        ]);
        expect(stepTitle()).toBe('Details');
        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1&step=details`);
        expect(screen.getByRole('status')).toHaveTextContent('All changes saved');
    });

    it('picks nothing about the event for the host', async () => {
        await openForm();
        screen.getAllByRole('radio').forEach((choice) => expect(choice).not.toBeChecked());

        pick(/Listed on uSync/);
        pick(/Tournament/);

        ['Event name', 'Link to your event', 'Team size', 'Start date', 'Start time'].forEach((label) =>
            expect(screen.getByLabelText(label)).toHaveValue(''),
        );
        expect(screen.getByRole('checkbox', { name: 'Does it run more than one day?' })).not.toBeChecked();
        expect(screen.getByText('In Eastern Time (America/New_York)')).toBeInTheDocument();
        expect(screen.getByText(/^Call of Duty\./)).toBeInTheDocument();
    });

    it('starts with the type and game of the page the host was on', async () => {
        await openForm('?type=lan&game=Halo');
        expect(screen.getByRole('radio', { name: /LAN/ })).toBeChecked();

        await next();

        expect(saveBodies()).toEqual([{ hostProfile: 'hostpub', eventType: 'lan', game: 'halo' }]);
    });

    it('starts a Draft Event with nothing filled in, as a missing field never blocks', async () => {
        await openForm();
        await next();
        expect(stepTitle()).toBe('Details');
        expect(saveBodies()).toEqual([{ hostProfile: 'hostpub' }]);
    });

    it('points a listed event to claiming it instead', async () => {
        await openForm();
        expect(screen.queryByRole('link', { name: 'Find it and claim it' })).not.toBeInTheDocument();
        pick(/Listed on uSync/);
        expect(screen.getByRole('link', { name: 'Find it and claim it' })).toHaveAttribute(
            'href',
            '/tournaments/call-of-duty-tournaments',
        );
    });

    it("can't host on uSync with bracket hosting off, and links to turning it on", async () => {
        signInAs({ profiles: [{ ...hostProfile, bracket_hosting: false }] });
        await openForm();
        expect(screen.getByRole('radio', { name: /Hosted on uSync/ })).toBeDisabled();
        expect(screen.getByRole('radio', { name: /Listed on uSync/ })).toBeEnabled();
        expect(screen.getByRole('link', { name: 'Turn on bracket hosting' })).toHaveAttribute(
            'href',
            '/settings/profile/host',
        );
    });

    it('has the steps of the kind of event it is', async () => {
        await openForm();
        const titles = () =>
            screen
                .getAllByRole('link')
                .map((link) => link.textContent)
                .filter((text) => /^\d/.test(text ?? ''));
        pick(/Listed on uSync/);
        expect(titles()).toEqual(['1 Basics', '2 Details', '3 Entry fee & prize', '4 Review']);
        pick(/Hosted on uSync/);
        expect(titles()).toEqual([
            '1 Basics',
            '2 Format',
            '3 Details',
            '4 Event admins',
            '5 Entry fee & prize',
            '6 Review',
        ]);
    });

    it('needs a host profile', async () => {
        signInAs({ profiles: [playerProfile] });
        await openForm();
        expect(screen.getByRole('link', { name: 'Add a host profile' })).toHaveAttribute(
            'href',
            '/settings/profile/add/host',
        );
    });

    it('says when the account failed to load, and tries again', async () => {
        signInAs({ profiles: [hostProfile], error: apiError(500, 'down') });
        await openForm();
        expect(screen.getByRole('alert')).toHaveTextContent("We couldn't load your account");

        signInAs({ profiles: [hostProfile] });
        await click('button', 'Try again');
        expect(stepTitle()).toBe('Basics');
    });
});

describe('coming back', () => {
    it('has every field as it was left, at the step in the URL', async () => {
        await openSaved('&step=details');
        expect(stepTitle()).toBe('Details');

        await openStep(/Basics/);

        expect(screen.getByRole('radio', { name: /Listed on uSync/ })).toBeChecked();
        expect(screen.getByRole('radio', { name: /Tournament/ })).toBeChecked();
        expect(screen.getByLabelText('Event name')).toHaveValue('Friday Cup');
        expect(screen.getByLabelText('Link to your event')).toHaveValue('https://example.gg/friday-cup');
        expect(screen.getByLabelText('Team size')).toHaveValue('4v4');
        expect(screen.getByLabelText('Start date')).toHaveValue('2027-03-05');
        expect(screen.getByLabelText('Start time')).toHaveValue('19:00');
        expect(screen.getByLabelText('Last day')).toHaveValue('2027-03-07');
        await passSeconds(10);
        expect(savesSent()).toEqual([]);
    });

    it('keeps the start in the timezone it was entered in, on a device in another one', async () => {
        inBrowserTimezone('America/Los_Angeles');
        await openSaved();
        expect(screen.getByLabelText('Start time')).toHaveValue('19:00');
        expect(screen.getByText('In Eastern Time (America/New_York)')).toBeInTheDocument();
    });

    it('goes back to the same Draft Event after the first Next', async () => {
        const view = await openForm();
        type('Event name', 'Friday Cup');
        await next();

        await view.goBack();

        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1`);
        expect(screen.getByLabelText('Event name')).toHaveValue('Friday Cup');
        type('Event name', 'Saturday Cup');
        await next();
        expect(savesSent().map(({ method }) => method)).toEqual(['post', 'patch']);
    });

    it.each([
        ['gone or someone else’s', 'draft-9'],
        ['not one at all', 'nope'],
    ])('says so when the Draft Event is %s', async (_why, draftId) => {
        const view = await openForm(`?draft=${draftId}`);
        expect(screen.getByRole('alert')).toHaveTextContent("This Draft Event isn't here");

        await click('link', 'Start a new event');
        expect(await screen.findByRole('heading', { name: 'Basics' })).toBeInTheDocument();
        expect(view.address()).toBe(EVENT_FORM_PATH);
        expect(screen.getByLabelText('Event name')).toHaveValue('');
    });

    it('keeps what was typed when the login token is refreshed', async () => {
        await openSaved();
        type('Event name', 'Saturday Cup');

        await refreshLoginToken();

        expect(screen.getByLabelText('Event name')).toHaveValue('Saturday Cup');
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ name: 'Saturday Cup' }]);
    });
});

describe('saving', () => {
    it('saves only what changed, a few seconds after an edit', async () => {
        await openSaved();
        type('Event name', 'Saturday Cup');
        type('Link to your event', '');
        expect(screen.getByRole('status')).toHaveTextContent('Unsaved changes');
        expect(savesSent()).toEqual([]);

        await passSeconds(5);

        expect(savesSent()).toEqual([
            { method: 'patch', path: '/event-drafts/draft-1', body: { name: 'Saturday Cup', externalUrl: null } },
        ]);
        expect(screen.getByRole('status')).toHaveTextContent('All changes saved');
    });

    it('saves while the host keeps typing', async () => {
        await openSaved();
        for (const name of ['S', 'Sa', 'Sat', 'Satu', 'Satur', 'Saturd']) {
            type('Event name', name);
            await passSeconds(1);
        }
        expect(savesSent().length).toBeGreaterThan(0);
    });

    it('saves when a step is opened, without waiting', async () => {
        await openSaved();
        type('Event name', 'Saturday Cup');
        await openStep(/Review/);
        expect(stepTitle()).toBe('Review');
        expect(saveBodies()).toEqual([{ name: 'Saturday Cup' }]);
    });

    it('creates nothing when a step is opened before the first Next', async () => {
        await openForm();
        type('Event name', 'Friday Cup');
        await openStep(/Review/);
        await passSeconds(10);
        expect(savesSent()).toEqual([]);

        await openStep(/Basics/);
        expect(screen.getByLabelText('Event name')).toHaveValue('Friday Cup');
    });

    it('sends one save at a time, in order', async () => {
        await openSaved();
        const release = holdSaves();
        type('Event name', 'Second');
        await passSeconds(5);
        type('Event name', 'Third');
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ name: 'Second' }]);
        expect(screen.getByRole('status')).toHaveTextContent('Saving…');

        await act(async () => release());
        await passSeconds(5);

        expect(saveBodies()).toEqual([{ name: 'Second' }, { name: 'Third' }]);
        expect(savedDraft('draft-1')?.name).toBe('Third');
        expect(screen.getByRole('status')).toHaveTextContent('All changes saved');
    });

    it('creates one Draft Event when Next is pressed twice', async () => {
        await openForm();
        const release = holdSaves();
        const button = screen.getByRole('button', { name: 'Next' });
        fireEvent.click(button);
        fireEvent.click(button);
        await act(async () => release());
        await settle();
        expect(savesSent()).toHaveLength(1);
        expect(stepTitle()).toBe('Details');
    });

    it('sends the timezone with the start', async () => {
        await openSaved();
        type('Start time', '20:00');
        await passSeconds(5);
        expect(saveBodies()).toEqual([{ startsAt: '2027-03-06T01:00:00.000Z', timezone: NEW_YORK }]);
    });

    it('shows a failed save and tries it again', async () => {
        await openSaved();
        failSaves(offline, apiError(503, 'down'));
        type('Event name', 'Saturday Cup');
        await passSeconds(4);
        expect(screen.getByRole('alert')).toHaveTextContent("Your latest changes aren't saved. We'll keep trying");
        expect(savesSent()).toHaveLength(1);

        await passSeconds(6);
        expect(savesSent()).toHaveLength(2);
        await passSeconds(11);

        expect(saveBodies()).toEqual(Array(3).fill({ name: 'Saturday Cup' }));
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('All changes saved');
    });

    it("stays on the step when the first Next can't create the Draft Event, and creates it later", async () => {
        const view = await openForm();
        type('Event name', 'Friday Cup');
        failSaves(offline);
        await next();
        expect(stepTitle()).toBe('Basics');

        await click('button', 'Try again now');

        expect(savedDraft('draft-1')?.name).toBe('Friday Cup');
        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1`);
        expect(screen.getByLabelText('Event name')).toHaveValue('Friday Cup');
    });

    it("shows why a save was refused when trying again can't help", async () => {
        await openForm();
        failSaves(apiError(409, 'You can have up to 10 draft events. Publish or delete one to start another.'));
        await next();
        expect(screen.getByRole('alert')).toHaveTextContent('You can have up to 10 draft events.');
        await passSeconds(70);
        expect(savesSent()).toHaveLength(1);
    });

    it('says when the Draft Event was deleted or published somewhere else', async () => {
        await openSaved();
        deleteDraft('draft-1');
        type('Event name', 'Saturday Cup');
        await passSeconds(4);
        expect(screen.getByRole('alert')).toHaveTextContent('This Draft Event is gone');
        await passSeconds(70);
        expect(savesSent()).toHaveLength(1);
        expect(screen.getByLabelText('Event name')).toHaveValue('Saturday Cup');
    });
});

describe("a value that can't be saved", () => {
    it('stays with its reason, blocks Next and lets the other fields save', async () => {
        await openSaved();
        type('Link to your event', 'http://example.gg');
        type('Event name', 'Saturday Cup');
        await passSeconds(5);

        const link = screen.getByLabelText('Link to your event');
        expect(link).toHaveValue('http://example.gg');
        expect(link).toBeInvalid();
        expect(link).toHaveAccessibleDescription(LINK_REASON);
        expect(saveBodies()).toEqual([{ name: 'Saturday Cup' }]);
        expect(screen.getByRole('status')).toHaveTextContent('Not everything in Basics is saved yet.');

        await next();
        expect(stepTitle()).toBe('Basics');
        expect(link).toHaveFocus();

        type('Link to your event', 'https://example.gg');
        expect(link).toBeValid();
        await next();
        expect(stepTitle()).toBe('Details');
        expect(saveBodies()).toEqual([{ name: 'Saturday Cup' }, { externalUrl: 'https://example.gg' }]);
    });

    it("isn't sent again once the API refuses it, and the rest is saved without it", async () => {
        await openSaved();
        failSaves(fieldRefused('name', 'Remove the null character from this text.'));
        type('Event name', 'Bad name');
        type('Team size', '2v2');
        await next();

        expect(stepTitle()).toBe('Basics');
        expect(screen.getByLabelText('Event name')).toHaveAccessibleDescription(
            'Remove the null character from this text.',
        );
        expect(saveBodies()).toEqual([{ name: 'Bad name', teamSize: '2v2' }, { teamSize: '2v2' }]);

        type('Event name', 'Good name');
        await next();
        expect(stepTitle()).toBe('Details');
        expect(savedDraft('draft-1')).toMatchObject({ name: 'Good name', teamSize: '2v2' });
    });

    it('can still be left for another step by opening it', async () => {
        await openSaved();
        type('Link to your event', 'nope');
        await openStep(/Details/);
        expect(stepTitle()).toBe('Details');
    });

    it("says a date without a time isn't saved, and doesn't block Next", async () => {
        await openSaved();
        type('Start time', '');
        await passSeconds(5);
        expect(screen.getByLabelText('Start date')).toHaveAccessibleDescription(
            "Add a start time too. The date isn't saved without it.",
        );
        expect(savesSent()).toEqual([]);
        await next();
        expect(stepTitle()).toBe('Details');
    });
});

describe('leaving', () => {
    const closeTab = () => {
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event);
        return event.defaultPrevented ? 'asked' : 'closed';
    };

    it('asks first while there are unsaved edits, and stays or goes as told', async () => {
        await openSaved();
        type('Event name', 'Saturday Cup');
        expect(closeTab()).toBe('asked');

        await click('link', 'LANs');
        expect(screen.getByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
        await click('button', 'Keep editing');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Event name')).toHaveValue('Saturday Cup');

        await click('link', 'LANs');
        await click('button', 'Leave without saving');
        expect(screen.getByText('Another page')).toBeInTheDocument();
    });

    it('asks before the back button leaves a new event that was filled in', async () => {
        const view = await openForm();
        type('Event name', 'Friday Cup');
        await view.goBack();
        expect(screen.getByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
    });

    it("doesn't ask when nothing was edited or everything is saved", async () => {
        await openSaved();
        expect(closeTab()).toBe('closed');
        type('Event name', 'Saturday Cup');
        await passSeconds(5);
        expect(closeTab()).toBe('closed');

        await click('link', 'LANs');
        expect(await screen.findByText('Another page')).toBeInTheDocument();
    });
});
