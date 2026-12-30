import { screen, within } from '@testing-library/react';
import type { HostedEvent } from 'services/brackets';
import {
    click,
    inBrowserTimezone,
    next,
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
    fieldRefused,
    failSaves,
    haveDraft,
    haveFullEvent,
    havePlaces,
    havePlayers,
    NO_ENTRY_FEE,
    offline,
    savedDraft,
    savesSent,
} from 'test/fakeEventApi';
import { eventAdmin, hostedEvent, hostedEventMoney } from 'test/hostedEvent';
import { passSeconds, settle } from 'test/settle';
import { EVENT_FORM_PATH } from 'utils/eventFormUrl';
import { HOSTING_DASHBOARD_PATH } from 'utils/hostEvents';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();

const FROM = '?from=evt-money-cup';

const openCopy = async (event: Partial<HostedEvent> = {}, address: string | null = null, search = '') => {
    haveFullEvent(hostedEvent(event), address);
    const view = await openForm(`${FROM}${search}`);
    // The event, then its address, after the Draft Events.
    await settle();
    await settle();
    await settle();
    return view;
};
const notice = () => screen.getByRole('region', { name: 'Duplicated event' });
const lan = {
    eventType: 'lan',
    game: 'Halo',
    gameKey: 'halo',
    gameTitleKey: null,
    gameModeKey: null,
    ruleset: null,
    venue: 'San Francisco, CA',
    timezone: 'America/Los_Angeles',
    startsAt: '2026-07-11T02:00:00+00:00',
};

it('starts a new event from one the host ran, and saves nothing until they press Next', async () => {
    havePlayers('Zyphr', 'Late');
    const view = await openCopy({
        money: hostedEventMoney({
            entryFeeCents: 550,
            prizeFunding: 'guaranteed',
            guaranteeCents: 4000,
            payoutStructure: [7000, 3000],
        }),
        admins: [eventAdmin('Zyphr', 'accepted'), eventAdmin('Late', 'invited')],
    });

    expect(notice()).toHaveTextContent('This starts as a copy of Money Cup');
    expect(within(notice()).queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Hosted on uSync/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Tournament/ })).toBeChecked();
    expect(screen.getByLabelText('Event name')).toHaveValue('Money Cup');
    expect(screen.getByLabelText('Team size')).toHaveValue('4v4');
    expect(screen.getByLabelText('Start date')).toHaveValue('');
    expect(screen.getByLabelText('Start time')).toHaveValue('19:00');

    await openStep(/Event admins/);
    await settle();
    expect(screen.getByRole('button', { name: "Don't invite Zyphr" })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: "Don't invite Late" })).not.toBeInTheDocument();
    await openStep(/Entry fee/);
    expect(screen.getByLabelText('Entry fee per player')).toHaveValue('5.50');
    expect(screen.getByLabelText('Guaranteed prize pool')).toHaveValue('40');
    await passSeconds(10);
    expect(savesSent()).toEqual([]);

    await openStep(/Basics/);
    type('Start date', '2027-01-15');
    await next();

    expect(savesSent()).toHaveLength(1);
    expect(savesSent()[0]).toMatchObject({ method: 'post', path: '/event-drafts' });
    expect(savedDraft('draft-1')).toEqual({
        hostProfile: 'hostpub',
        hosting: 'hosted',
        eventType: 'tournament',
        name: 'Money Cup',
        description: 'Bring your own controller.',
        game: 'call_of_duty',
        gameTitle: 'black_ops_7',
        gameMode: 'hardpoint',
        ruleset: 'cdl',
        teamSize: '4v4',
        platform: 'console_only',
        restrictions: ['No snipers'],
        format: 'double_elim',
        bestOf: 5,
        finalBestOf: 7,
        maxEntrants: 32,
        minEntrants: 8,
        noShowMinutes: 20,
        signupForm: {
            playerFields: ['Twitter / X'],
            questions: [{ label: 'Shirt size', type: 'select', options: 'S, M', required: true }],
        },
        admins: ['zyphr'],
        startsAt: '2027-01-16T00:00:00.000Z',
        timezone: 'America/New_York',
        entryFeeCents: 550,
        prizeFunding: 'guaranteed',
        guaranteeCents: 4000,
        payoutStructure: [7000, 3000],
    });
    expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1&step=format`);
    expect(notice()).toBeInTheDocument();
});

describe('moving around before anything is saved', () => {
    it('keeps the event it copies in the address, so a refresh starts from it again', async () => {
        const view = await openCopy();
        await openStep(/Format/);
        expect(view.address()).toBe(`${EVENT_FORM_PATH}${FROM}&step=format`);
        view.unmount();

        await openCopy({}, null, '&step=format');
        expect(stepTitle()).toBe('Format');
        expect(screen.getByLabelText('Max teams')).toHaveValue(32);
        expect(savesSent()).toEqual([]);
    });

    it('asks before edits to the copy are lost to a blank event', async () => {
        const view = await openCopy();
        type('Event name', 'Money Cup 2');
        await openStep(/Format/);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        await view.goTo(EVENT_FORM_PATH);
        await click('button', 'Leave without saving');
        await settle();
        expect(screen.getByLabelText('Event name')).toHaveValue('');
    });
});

it('opens the Draft Event after a refresh, with its own changes and not another copy', async () => {
    const view = await openCopy();
    type('Start date', '2027-01-15');
    await next();
    await openStep(/Basics/);
    type('Event name', 'Money Cup 2');
    await passSeconds(5);
    const address = view.address();
    view.unmount();

    await openForm(address.replace(EVENT_FORM_PATH, ''));
    expect(screen.getByLabelText('Event name')).toHaveValue('Money Cup 2');
    expect(screen.getByLabelText('Start time')).toHaveValue('19:00');
    expect(savesSent().map(({ method }) => method)).toEqual(['post', 'patch']);
});

it('leaves the entry fee for the host to pick after an event that sold passes, and says why', async () => {
    await openCopy({
        entryFee: '$20',
        payments: { enabled: true, tiers: [{ name: 'Player Pass', price: '20', capacity: '' }] },
    });
    expect(notice()).toHaveTextContent("The entry fee wasn't copied, because the event sold passes");
    await openStep(/Entry fee/);
    expect(screen.getByRole('radio', { name: 'Free' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Paid' })).not.toBeChecked();
    await next();
    expect(saveBodies()[0]).not.toHaveProperty('entryFeeCents');
    expect(saveBodies()[0]).not.toHaveProperty('payments');
    await settle();
    expect(screen.getByRole('link', { name: NO_ENTRY_FEE })).toBeInTheDocument();
});

it('says which fee was only text, as that never became an amount', async () => {
    await openCopy({ entryFee: '$20 at the door' });
    expect(notice()).toHaveTextContent('it was only written as "$20 at the door"');
});

describe('a LAN', () => {
    it("fills in the address to search again, and keeps the venue's time of day from another timezone", async () => {
        inBrowserTimezone('America/New_York');
        havePlaces({
            reference: 'sf',
            address: '1, Example Plaza, San Francisco, California, 94103, United States',
            city: 'San Francisco',
            state: 'CA',
            exact: true,
            timezone: 'America/Los_Angeles',
        });
        await openCopy(lan, '1 Example Plaza, San Francisco');
        expect(within(notice()).queryByRole('listitem')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Address')).toHaveValue('1 Example Plaza, San Francisco');
        expect(screen.getByText('Press Find, then pick the right match.')).toBeInTheDocument();
        expect(screen.getByLabelText('Start time')).toBeDisabled();
        expect(screen.getByLabelText('Start time')).toHaveValue('19:00');

        await click('button', 'Find');
        await click('button', '1, Example Plaza, San Francisco, California, 94103, United States');
        await settle();
        await settle();
        type('Start date', '2027-01-15');
        await passSeconds(5);
        expect(savedDraft('draft-1')).toMatchObject({
            address: '1 Example Plaza, San Francisco',
            startsAt: '2027-01-16T03:00:00.000Z',
        });
    });

    it('starts without the address and time of an older one, and says why', async () => {
        await openCopy({ ...lan, venue: 'The old mill, Dayton', timezone: null });
        expect(screen.getByLabelText('Address')).toHaveValue('');
        expect(screen.getByLabelText('Start time')).toHaveValue('');
        expect(notice()).toHaveTextContent('uSync only has "The old mill, Dayton" for it');
        expect(notice()).toHaveTextContent("The start time wasn't copied");
    });
});

it('leaves the type for the host to pick after a league', async () => {
    await openCopy({ eventType: 'league' });
    expect(screen.getByLabelText('Event name')).toHaveValue('Money Cup');
    expect(screen.getByRole('radio', { name: /LAN/ })).not.toBeChecked();
    expect(notice()).toHaveTextContent("Leagues can't be posted for now");
    pick(/Tournament/);
    expect(screen.getByLabelText('Start time')).toHaveValue('19:00');
});

it('saves the rest when the API no longer accepts a copied value, and says which', async () => {
    failSaves(fieldRefused('teamSize', 'Pick a team size.'));
    await openCopy();
    await next();
    expect(stepTitle()).toBe('Basics');
    expect(screen.getByLabelText('Team size')).toHaveAccessibleDescription('Pick a team size.');
    expect(savedDraft('draft-1')).toMatchObject({ name: 'Money Cup', format: 'double_elim' });
    expect(savedDraft('draft-1')).not.toHaveProperty('teamSize');
});

describe("an event that can't be duplicated", () => {
    it.each<[string, () => void]>([
        ['gone', () => {}],
        ["someone else's", () => haveFullEvent(hostedEvent({ isEventOwner: false }))],
        ['one the account only helps run', () => haveFullEvent(hostedEvent({ isEventOwner: false, canManage: true }))],
        ['a listed LAN with a bracket', () => haveFullEvent(hostedEvent({ ...lan, listedLan: true }))],
    ])('says so for one that is %s, and offers a new one', async (_why, have) => {
        have();
        const view = await openForm(FROM);
        await settle();
        expect(screen.getByRole('alert')).toHaveTextContent("This event can't be duplicated");
        await click('link', 'Start a new event');
        await settle();
        expect(view.address()).toBe(EVENT_FORM_PATH);
        expect(screen.getByLabelText('Event name')).toHaveValue('');
        expect(savesSent()).toEqual([]);
    });

    it.each([
        ['the event', '/brackets/evt-money-cup', offline],
        ['its address', '/events/evt-money-cup/address', apiError(500, 'down')],
    ])('tries again when %s failed to load, rather than copying a part of it', async (_what, path, error) => {
        failNext('get', path, error);
        await openCopy(lan, '1 Example Plaza');
        expect(screen.getByRole('alert')).toHaveTextContent("We couldn't load the event to duplicate");
        await click('button', 'Try again');
        await settle();
        await settle();
        expect(screen.getByLabelText('Address')).toHaveValue('1 Example Plaza');
    });
});

describe('with Draft Events saved', () => {
    it('offers to resume one beside the copy', async () => {
        haveDraft('draft-1', { name: 'Older Cup' });
        const view = await openCopy();
        expect(screen.getByLabelText('Event name')).toHaveValue('Money Cup');
        await click('link', 'Older Cup');
        await settle();
        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1`);
        expect(screen.getByLabelText('Event name')).toHaveValue('Older Cup');
        expect(screen.queryByRole('region', { name: 'Duplicated event' })).not.toBeInTheDocument();
    });

    it('sends a host with 10 to them', async () => {
        Array.from({ length: 10 }, (_, index) => haveDraft(`draft-${index + 1}`, { name: `Cup ${index + 1}` }));
        const view = await openCopy();
        expect(view.address()).toBe(HOSTING_DASHBOARD_PATH);
        expect(savesSent()).toEqual([]);
    });
});
