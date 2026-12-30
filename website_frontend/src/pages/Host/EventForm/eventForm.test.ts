import type { HostedEvent } from 'services/brackets';
import type { SavedDraftFields } from 'services/eventDrafts';
import { inBrowserTimezone } from 'test/browserTimezone';
import { eventAdmin, hostedEvent, hostedEventMoney } from 'test/hostedEvent';
import { eventFormFromHosted } from './duplicatedEvent';
import { blankEventForm, eventFormFromSaved, hostedSettings, readEventForm } from './eventForm';
import type { EventForm, HostedSettings } from './eventForm';
import { guaranteeToPay, hostedMoney } from './eventFormMoney';
import { changedFields } from './savedFields';
import type { SavedField } from './savedFields';

const listedTournament: SavedDraftFields = {
    hostProfile: 'hostpub',
    hosting: 'listed',
    eventType: 'tournament',
    name: 'Friday Cup',
    externalUrl: 'https://example.gg/friday-cup',
    game: 'call_of_duty',
    teamSize: '4v4',
    startsAt: '2027-03-06T00:00:00Z',
    timezone: 'America/New_York',
    endDate: '2027-03-07',
    description: 'Double elimination.\nSpectators watch for free.',
    bestOf: 3,
    gameTitle: 'black_ops_7',
    gameMode: 'search_and_destroy',
    platform: 'pc_allowed',
    regions: ['NA', 'EU'],
    skills: ['Novice', 'Amateur'],
    entryFeeCents: 8125,
    prizeCents: 50_000,
    prizeBasis: 'entrant_based',
};

const hostedDefaults: SavedDraftFields = {
    format: 'single_elim',
    platform: 'pc_allowed',
    bestOf: 3,
    maxEntrants: 16,
    noShowMinutes: 10,
    signupForm: { playerFields: ['Discord'], questions: [] },
};
const hostedTournament: SavedDraftFields = {
    ...hostedDefaults,
    hostProfile: 'hostpub',
    hosting: 'hosted',
    eventType: 'tournament',
    name: 'Friday Cup',
    game: 'call_of_duty',
    gameTitle: 'black_ops_7',
    gameMode: 'hardpoint',
    ruleset: 'cdl',
    teamSize: '4v4',
    startsAt: '2027-03-06T00:00:00Z',
    timezone: 'America/New_York',
    format: 'double_elim',
    platform: 'console_only',
    bestOf: 5,
    finalBestOf: 7,
    maxEntrants: 32,
    minEntrants: 8,
    noShowMinutes: 0,
    restrictions: ['No snipers'],
    admins: ['admin-1', 'admin-2'],
    signupForm: {
        playerFields: [],
        questions: [{ label: 'Shirt size', type: 'select', options: 'S, M', required: true }],
    },
    entryFeeCents: 0,
    prize: 'A trophy',
};

const tournamentForm = (changes: Partial<EventForm> = {}): EventForm => ({
    ...eventFormFromSaved(listedTournament),
    ...changes,
});

describe('a saved form as an event form', () => {
    it('shows the start as the local time it was entered as, wherever the browser is', () => {
        expect(eventFormFromSaved(listedTournament)).toMatchObject({
            startDate: '2027-03-05',
            startTime: '19:00',
            timezone: 'America/New_York',
            runsSeveralDays: true,
            lastDay: '2027-03-07',
        });
    });

    it.each<[string, SavedDraftFields]>([
        ['a listed tournament', listedTournament],
        ['one that runs for a day', { ...listedTournament, endDate: undefined }],
        ['one with only a name', { hosting: 'listed', eventType: 'tournament', game: 'call_of_duty', name: 'Cup' }],
        ['a hosted tournament', hostedTournament],
        ['one with the defaults', { ...hostedTournament, ...hostedDefaults }],
        [
            'one with no cap, minimum or no-show timer',
            { hosting: 'hosted', ...hostedDefaults, maxEntrants: undefined, noShowMinutes: undefined },
        ],
        ['one switched to listed', { ...hostedTournament, hosting: 'listed' }],
        ['a listed tournament switched to hosted', { ...listedTournament, ...hostedDefaults, hosting: 'hosted' }],
        ['a LAN with only a game', { hosting: 'listed', eventType: 'lan', game: 'halo' }],
        ['a convention', { hosting: 'listed', eventType: 'convention', name: 'GameCon' }],
        ['a league saved through the API', { eventType: 'league', name: 'Winter League' }],
        ['a free one with no prize', { ...listedTournament, entryFeeCents: 0, prizeCents: 0, prizeBasis: undefined }],
        ['a prize whose amount is not known yet', { ...listedTournament, prizeCents: undefined }],
        ['nothing yet', {}],
    ])('comes back unchanged: %s', (_kind, saved) => {
        const { values, unsaved } = readEventForm(eventFormFromSaved(saved));
        expect(changedFields(values, saved)).toEqual({});
        expect(unsaved).toEqual({});
    });

    it.each([
        ['before the clocks go forward', '2027-03-13', '19:00', '2027-03-14T00:00:00.000Z'],
        ['after the clocks go forward', '2027-03-14', '19:00', '2027-03-14T23:00:00.000Z'],
        ['before the clocks go back', '2027-11-06', '19:00', '2027-11-06T23:00:00.000Z'],
        ['after the clocks go back', '2027-11-07', '19:00', '2027-11-08T00:00:00.000Z'],
        ['a time that comes twice, as the first', '2027-11-07', '01:30', '2027-11-07T05:30:00.000Z'],
        ['a skipped time, an hour later', '2027-03-14', '02:30', '2027-03-14T07:30:00.000Z'],
    ])('reads the start %s', (_when, startDate, startTime, startsAt) => {
        expect(readEventForm(tournamentForm({ startDate, startTime })).values.startsAt).toBe(startsAt);
    });
});

it("shows the event's own images, and never saves them", () => {
    const form = eventFormFromSaved({ bannerImg: 'https://images.test/cup.png', headerImg: null });
    expect(form).toMatchObject({ bannerImg: 'https://images.test/cup.png', headerImg: '' });
    const { values } = readEventForm(form);
    expect(values).not.toHaveProperty('bannerImg');
    expect(values).not.toHaveProperty('headerImg');
});

describe('the entry fee and prize', () => {
    it('shows a fee as paid, no fee as free, and neither while nothing is saved', () => {
        expect(eventFormFromSaved(listedTournament)).toMatchObject({ pricing: 'paid', entryFee: '81.25' });
        expect(eventFormFromSaved({ entryFeeCents: 0 })).toMatchObject({ pricing: 'free', entryFee: '' });
        expect(eventFormFromSaved({})).toMatchObject({ pricing: '', entryFee: '', prizeKind: '', prize: '' });
    });

    it('saves free as an entry fee of 0, whatever was typed before', () => {
        const { values } = readEventForm(tournamentForm({ pricing: 'free' }));
        expect(changedFields(values, listedTournament)).toEqual({ entryFeeCents: 0 });
    });

    it('clears a saved free when the host picks paid, so it is never published free by accident', () => {
        const saved: SavedDraftFields = { ...listedTournament, entryFeeCents: 0 };
        const { values, unsaved } = readEventForm({ ...eventFormFromSaved(saved), pricing: 'paid' });
        expect(changedFields(values, saved)).toEqual({ entryFeeCents: null });
        expect(unsaved).toEqual({});
    });

    it('saves no prize as 0, without a basis', () => {
        const { values } = readEventForm(tournamentForm({ prizeKind: 'none' }));
        expect(changedFields(values, listedTournament)).toEqual({ prizeCents: 0, prizeBasis: null });
    });

    it.each([
        ['ten', 'Enter an amount in dollars, like 25 or 25.50.'],
        ['-5', 'Enter an amount in dollars, like 25 or 25.50.'],
        ['99999999', 'Enter an amount of up to $21,474,836.47.'],
    ])('refuses %s as an amount', (amount, reason) => {
        const { values, unsaved } = readEventForm(tournamentForm({ entryFee: amount, prize: amount }));
        const refused = { reason, isRefused: true };
        expect(unsaved).toEqual({ entryFeeCents: refused, prizeCents: refused });
        expect(changedFields(values, listedTournament)).toEqual({});
    });

    it('refuses a paid event of $0 and a prize of $0, which contradict what was picked', () => {
        const { unsaved } = readEventForm(tournamentForm({ entryFee: '0', prize: '0.00' }));
        expect(unsaved).toEqual({
            entryFeeCents: { reason: 'Enter an amount above $0, or pick Free.', isRefused: true },
            prizeCents: { reason: 'Enter an amount above $0, or pick None.', isRefused: true },
        });
    });

    it("keeps a listed event's prize that the host switched away from, right or wrong", () => {
        const { values, unsaved } = readEventForm(tournamentForm({ hosting: 'hosted', prize: 'nope' }));
        expect(unsaved).toEqual({});
        expect(changedFields(values, { ...listedTournament, ...hostedDefaults })).toEqual({ hosting: 'hosted' });
    });
});

describe('what an event form saves', () => {
    it('only sends what changed, and clears what was emptied', () => {
        const { values } = readEventForm(tournamentForm({ name: 'Saturday Cup', externalUrl: '' }));
        expect(changedFields(values, listedTournament)).toEqual({ name: 'Saturday Cup', externalUrl: null });
    });

    it('sends the timezone whenever it sends the start', () => {
        const { values } = readEventForm(tournamentForm({ startTime: '20:00' }));
        expect(changedFields(values, listedTournament)).toEqual({
            startsAt: '2027-03-06T01:00:00.000Z',
            timezone: 'America/New_York',
        });
    });

    it('drops the last day of a tournament that no longer runs for several days', () => {
        const { values } = readEventForm(tournamentForm({ runsSeveralDays: false }));
        expect(changedFields(values, listedTournament)).toEqual({ endDate: null });
    });

    it.each(['http://example.gg', 'example.gg/cup', 'https://example', 'https://example.gg/a b', 'https://'])(
        'refuses the link %s',
        (externalUrl) => {
            const { values, unsaved } = readEventForm(tournamentForm({ externalUrl }));
            expect(values).not.toHaveProperty('externalUrl');
            expect(unsaved.externalUrl).toEqual({
                reason: 'Enter a full link that starts with https://.',
                isRefused: true,
            });
        },
    );

    it('clears a description that was emptied and lists nothing is picked from', () => {
        const { values } = readEventForm(tournamentForm({ description: ' ', regions: [], skills: [], bestOf: '' }));
        expect(changedFields(values, listedTournament)).toEqual({
            description: null,
            regions: null,
            skills: null,
            bestOf: null,
        });
    });

    it('refuses a year no event could be in', () => {
        const { unsaved } = readEventForm(tournamentForm({ startDate: '0202-03-05', lastDay: '2101-01-01' }));
        const refused = { reason: 'Pick a date between 2000 and 2100.', isRefused: true };
        expect(unsaved).toEqual({ startsAt: refused, endDate: refused });
    });

    it('says when half a start or a missing last day is not saved, without refusing it', () => {
        const { values, unsaved } = readEventForm(tournamentForm({ startTime: '', lastDay: '' }));
        expect(unsaved).toEqual({
            startsAt: { reason: "Add a start time too. The date isn't saved without it.", isRefused: false },
            endDate: { reason: 'Add the last day.', isRefused: false },
        });
        expect(changedFields(values, listedTournament)).toEqual({});
    });

    it('keeps a listed link that the host switched away from, right or wrong', () => {
        const { values, unsaved } = readEventForm(tournamentForm({ hosting: 'hosted', externalUrl: 'nope' }));
        expect(unsaved).toEqual({});
        expect(changedFields(values, { ...listedTournament, ...hostedDefaults })).toEqual({ hosting: 'hosted' });
    });
});

it('starts a form with only what came from the page the host was on', () => {
    const { values } = readEventForm(blankEventForm({ hostProfile: 'hostpub', eventType: 'lan', game: 'halo' }));
    expect(changedFields(values, {})).toEqual({ hostProfile: 'hostpub', eventType: 'lan', game: 'halo' });
});

const pickedLan: SavedDraftFields = {
    hosting: 'listed',
    eventType: 'lan',
    name: 'Bay Brawl',
    game: 'halo',
    teamSize: '4v4',
    address: '1 Example Plaza, San Francisco',
    addressMatch: {
        address: '1, Example Plaza, San Francisco, California, 94103, United States',
        city: 'San Francisco',
        state: 'CA',
        exact: true,
        latitude: 37.77,
        longitude: -122.41,
        timezone: 'America/Los_Angeles',
    },
    startsAt: '2027-03-06T03:00:00Z',
    endDate: '2027-03-07',
};
const lanByHand: SavedDraftFields = {
    ...pickedLan,
    addressMatch: undefined,
    address: 'The old mill',
    city: 'Dayton',
    state: 'OH',
    timezone: 'America/New_York',
    startsAt: '2027-03-06T00:00:00Z',
};
const changesTo = (saved: SavedDraftFields, changes: Partial<EventForm>) =>
    changedFields(readEventForm({ ...eventFormFromSaved(saved), ...changes }).values, saved);

describe('where a LAN or convention is, and its start there', () => {
    it.each<[string, SavedDraftFields]>([
        ['a LAN with a picked match', pickedLan],
        ['one entered by hand', lanByHand],
        ['a convention with a picked match', { ...pickedLan, eventType: 'convention', game: undefined }],
        ['an address typed but not picked', { eventType: 'lan', address: 'The old mill' }],
        ['an address changed after a pick', { ...pickedLan, addressMatch: undefined, timezone: 'America/Los_Angeles' }],
        ['a timezone left beside a picked match', { ...pickedLan, timezone: 'America/New_York' }],
        [
            'a tournament that was a LAN before',
            { ...pickedLan, eventType: 'tournament', game: 'call_of_duty', timezone: 'America/New_York' },
        ],
    ])('comes back unchanged: %s', (_kind, saved) => {
        const { values, unsaved } = readEventForm(eventFormFromSaved(saved));
        expect(changedFields(values, saved)).toEqual({});
        expect(unsaved).toEqual({});
    });

    it('starts at the local time at the venue', () => {
        expect(eventFormFromSaved(pickedLan)).toMatchObject({ startDate: '2027-03-05', startTime: '19:00' });
        expect(eventFormFromSaved(lanByHand)).toMatchObject({ startDate: '2027-03-05', startTime: '19:00' });
    });

    it.each([
        ['before the clocks go forward', '2027-03-13', '19:00', '2027-03-14T03:00:00.000Z'],
        ['after the clocks go forward', '2027-03-14', '19:00', '2027-03-15T02:00:00.000Z'],
        ['before the clocks go back', '2027-11-06', '19:00', '2027-11-07T02:00:00.000Z'],
        ['after the clocks go back', '2027-11-07', '19:00', '2027-11-08T03:00:00.000Z'],
    ])('reads a start at the venue %s', (_when, startDate, startTime, startsAt) => {
        expect(changesTo(pickedLan, { startDate, startTime })).toEqual({ startsAt });
    });

    it('keeps the local time when another timezone is entered by hand', () => {
        expect(changesTo(lanByHand, { venueTimezone: 'America/Los_Angeles' })).toEqual({
            startsAt: '2027-03-06T03:00:00.000Z',
            timezone: 'America/Los_Angeles',
        });
    });

    it("doesn't move a saved start by saving the timezone without it", () => {
        expect(changesTo(lanByHand, { venueTimezone: 'America/Los_Angeles', startTime: '' })).toEqual({});
        expect(
            changesTo({ ...lanByHand, startsAt: undefined }, { venueTimezone: 'America/Denver', startTime: '' }),
        ).toEqual({ timezone: 'America/Denver' });
    });

    it('drops the match and keeps its timezone once the address changes, until it is typed back', () => {
        expect(changesTo(pickedLan, { address: '2 Example Plaza' })).toEqual({
            address: '2 Example Plaza',
            timezone: 'America/Los_Angeles',
        });
        expect(changesTo(pickedLan, { address: ' 1 Example Plaza, San Francisco ' })).toEqual({});
    });

    it.each(['94103', 'Dayton, OH'])('refuses %s as a city', (city) => {
        const { unsaved } = readEventForm({ ...eventFormFromSaved(lanByHand), city });
        expect(unsaved).toEqual({
            city: { reason: 'Enter only the city, without numbers or commas.', isRefused: true },
        });
    });

    it("never starts a tournament in a venue's timezone", () => {
        jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
            ...new Intl.DateTimeFormat('en-US').resolvedOptions(),
            timeZone: 'America/New_York',
        });
        expect(changesTo(pickedLan, { eventType: 'tournament' })).toMatchObject({
            startsAt: '2027-03-06T00:00:00.000Z',
            timezone: 'America/New_York',
        });
        jest.restoreAllMocks();
    });

    it("never starts a LAN in a tournament's timezone: the start isn't saved until the venue is known", () => {
        expect(changesTo(listedTournament, { eventType: 'lan' })).toEqual({
            eventType: 'lan',
            game: null,
            startsAt: null,
            timezone: null,
        });
    });
});

const switchTo = (hosting: 'hosted' | 'listed', form: EventForm, changes: Partial<EventForm> = {}): EventForm => ({
    ...form,
    hosting,
    ...changes,
});
/** What a reload after saving comes back with. */
const reloaded = (form: EventForm, saved: SavedDraftFields): SavedDraftFields => ({
    ...saved,
    ...changedFields(readEventForm(form).values, saved),
});

describe('the settings only a hosted event has', () => {
    it("saves today's defaults for a hosted event, and none of them for a listed one", () => {
        const blank = blankEventForm({ hostProfile: 'hostpub', eventType: 'tournament' });
        const base = { hostProfile: 'hostpub', eventType: 'tournament', game: 'call_of_duty' };
        expect(changedFields(readEventForm(switchTo('hosted', blank)).values, {})).toEqual({
            ...base,
            hosting: 'hosted',
            ...hostedDefaults,
        });
        expect(changedFields(readEventForm(switchTo('listed', blank)).values, {})).toEqual({
            ...base,
            hosting: 'listed',
        });
    });

    it("doesn't pass a hosted event's default best of on to a listed one, even after a reload", () => {
        const saved: SavedDraftFields = { ...hostedTournament, ...hostedDefaults };
        const listed = switchTo('listed', eventFormFromSaved(saved));
        expect(listed.bestOf).toBe('');
        expect(changedFields(readEventForm(listed).values, saved)).toEqual({
            hosting: 'listed',
            bestOf: null,
            platform: null,
        });
    });

    it('keeps what a hosted event had after going to listed and back, with a reload each time', () => {
        for (const saved of [hostedTournament, { ...hostedTournament, ...hostedDefaults }]) {
            const listed = reloaded(switchTo('listed', eventFormFromSaved(saved)), saved);
            const back = reloaded(switchTo('hosted', eventFormFromSaved(listed)), listed);
            expect(changedFields(readEventForm(eventFormFromSaved(back)).values, saved)).toEqual({});
        }
    });

    it('keeps no cap and no timer after going to listed and back', () => {
        const saved: SavedDraftFields = { ...hostedTournament, maxEntrants: undefined, noShowMinutes: undefined };
        const listed = reloaded(switchTo('listed', eventFormFromSaved(saved)), saved);
        expect(hostedSettings(eventFormFromSaved(listed))).toMatchObject({
            maxEntrants: { isOn: false },
            noShowMinutes: { isOn: false },
        });
    });

    it('saves what was typed just before a switch, though the other kind hides it', () => {
        const typedLink = { externalUrl: 'https://example.gg/new', address: '1 Example Plaza' };
        expect(
            changedFields(readEventForm(switchTo('hosted', tournamentForm(), typedLink)).values, listedTournament),
        ).toMatchObject(typedLink);
        const typedMax = { hosted: { maxEntrants: { isOn: true, text: '64' } } };
        expect(
            changedFields(readEventForm(switchTo('listed', tournamentForm(), typedMax)).values, listedTournament),
        ).toEqual({
            maxEntrants: 64,
        });
    });

    it.each([
        ['maxEntrants', '1'],
        ['maxEntrants', '1025'],
        ['maxEntrants', '2.5'],
        ['minEntrants', '1'],
        ['noShowMinutes', '241'],
        ['noShowMinutes', '-1'],
    ] as const)('refuses %s of %s, but only while the event is hosted', (field, text) => {
        const form = { ...eventFormFromSaved(hostedTournament), hosted: { [field]: { isOn: true, text } } };
        const { values, unsaved } = readEventForm(form);
        expect(unsaved).toEqual({ [field]: { reason: expect.stringContaining('whole number'), isRefused: true } });
        expect(values).not.toHaveProperty(field);
        expect(readEventForm(switchTo('listed', form)).unsaved).toEqual({});
    });

    it("doesn't save an emptied limit as no cap, and doesn't block Next with it", () => {
        const form = { ...eventFormFromSaved(hostedTournament), hosted: { maxEntrants: { isOn: true, text: '' } } };
        const { values, unsaved } = readEventForm(form);
        expect(values).not.toHaveProperty('maxEntrants');
        expect(unsaved.maxEntrants?.isRefused).toBe(false);
    });

    it('refuses finals with the best of every other match, the default one too', () => {
        const form = {
            ...eventFormFromSaved(hostedTournament),
            bestOf: '',
            hosted: { finalBestOf: { isOn: true, text: '3' } },
        };
        expect(readEventForm(form).unsaved.finalBestOf?.isRefused).toBe(true);
    });

    it('leaves out restrictions and questions nothing was typed in', () => {
        const { signupForm } = hostedSettings(eventFormFromSaved(hostedTournament));
        const { values } = readEventForm({
            ...eventFormFromSaved(hostedTournament),
            restrictions: ['', ' No snipers '],
            hosted: {
                signupForm: {
                    ...signupForm,
                    questions: [...signupForm.questions, { label: ' ', type: 'text', options: '', required: false }],
                },
            },
        });
        expect(values.restrictions).toEqual(['No snipers']);
        expect(values.signupForm).toEqual(hostedTournament.signupForm);
    });
});

describe('a convention switched to hosted, which has no type until the host picks one', () => {
    it.each([
        ['with a picked match', pickedLan],
        ['entered by hand', { ...lanByHand, timezone: 'America/Los_Angeles', startsAt: '2027-03-06T03:00:00Z' }],
    ])("keeps the venue's start through a reload: %s", (_how, lan) => {
        const convention: SavedDraftFields = { ...lan, eventType: 'convention', game: undefined };
        const saved = reloaded(switchTo('hosted', eventFormFromSaved(convention), { eventType: '' }), convention);
        const form = eventFormFromSaved(saved);
        expect(form).toMatchObject({ eventType: '', startDate: '2027-03-05', startTime: '19:00' });
        expect(changedFields(readEventForm(form).values, saved)).toEqual({});
        expect(changedFields(readEventForm({ ...form, eventType: 'lan' }).values, saved)).toEqual({ eventType: 'lan' });
    });
});

describe("a hosted event's entry fee and prize money", () => {
    const { prize: _trophy, ...withoutTrophy } = hostedTournament;
    const guaranteed: SavedDraftFields = {
        ...withoutTrophy,
        prizeFunding: 'guaranteed',
        guaranteeCents: 10_000,
        payoutStructure: [7000, 3000],
    };
    const entryFunded: SavedDraftFields = {
        ...withoutTrophy,
        entryFeeCents: 1250,
        prizeFunding: 'entry_funded',
        hostCutBps: 1500,
        payoutStructure: [4000, 3000, 2000, 1000],
    };
    const everyWay: SavedDraftFields = { ...entryFunded, guaranteeCents: 10_000 };
    const listedToo: SavedDraftFields = { ...everyWay, prizeCents: 50_000, prizeBasis: 'guaranteed' };

    it.each<[string, SavedDraftFields]>([
        ['a guaranteed prize', guaranteed],
        ['one with an entry fee', { ...guaranteed, entryFeeCents: 500 }],
        ['a prize from the entry fees', entryFunded],
        ['no host cut', { ...entryFunded, hostCutBps: 0 }],
        ['a guarantee kept from before', everyWay],
        ['prizes of both kinds of event', listedToo],
        ['shares that do not add up yet', { ...guaranteed, payoutStructure: [5000, 0] }],
        ['a guarantee not entered yet', { ...guaranteed, guaranteeCents: undefined }],
        ['a fee not entered yet', { ...entryFunded, entryFeeCents: undefined }],
        ['a listed event that was hosted', { ...listedToo, hosting: 'listed' }],
    ])('comes back unchanged: %s', (_kind, saved) => {
        const { values, unsaved } = readEventForm(eventFormFromSaved(saved));
        expect(changedFields(values, saved)).toEqual({});
        expect(unsaved).toEqual({});
    });

    it('is the same after going to listed and back, with a reload each time', () => {
        for (const saved of [guaranteed, everyWay, listedToo]) {
            const listed = reloaded(switchTo('listed', eventFormFromSaved(saved)), saved);
            const back = reloaded(switchTo('hosted', eventFormFromSaved(listed)), listed);
            expect(hostedMoney(eventFormFromSaved(back))).toEqual(hostedMoney(eventFormFromSaved(saved)));
            expect(eventFormFromSaved(back)).toMatchObject({
                prize: eventFormFromSaved(saved).prize,
                prizeKind: eventFormFromSaved(saved).prizeKind,
            });
        }
    });

    it("never takes a listed event's prize as a hosted one's", () => {
        const saved = reloaded(switchTo('hosted', tournamentForm()), listedTournament);
        expect(hostedMoney(eventFormFromSaved(saved))).toMatchObject({ prize: 'none', guarantee: '' });
        expect(saved.prizeFunding).toBeUndefined();
        expect(saved).toMatchObject({ prizeCents: 50_000, prizeBasis: 'entrant_based' });
        expect(guaranteeToPay(eventFormFromSaved(saved))).toBeNull();
    });

    it("never takes a hosted event's prize as a listed one's", () => {
        const saved = reloaded(switchTo('listed', eventFormFromSaved(guaranteed)), guaranteed);
        expect(eventFormFromSaved(saved)).toMatchObject({ prizeKind: '', prize: '' });
        expect(guaranteeToPay(eventFormFromSaved(saved))).toBeNull();
    });

    it('saves the defaults it shows, so an event is never published with others', () => {
        const form = eventFormFromSaved({ ...withoutTrophy, entryFeeCents: 500, prizeFunding: 'entry_funded' });
        expect(readEventForm(form).values).toMatchObject({ hostCutBps: 1000, payoutStructure: [5000, 3000, 2000] });
        expect(readEventForm(form).values).not.toHaveProperty('guaranteeCents');
    });

    it('sends the prize as text only while there is no prize money', () => {
        const form = eventFormFromSaved(hostedTournament);
        expect(readEventForm(form).values.prize).toBe('A trophy');
        const withMoney = {
            ...form,
            hosted: { ...form.hosted, prizeFunding: 'guaranteed', guaranteeCents: '100' },
        } as const;
        expect(readEventForm(withMoney).values.prize).toBeNull();
        expect(readEventForm(switchTo('listed', withMoney)).values.prize).toBeNull();
    });

    it('never sends the entry fee as text', () => {
        for (const saved of [guaranteed, entryFunded, listedTournament]) {
            expect(readEventForm(eventFormFromSaved(saved)).values).not.toHaveProperty('entryFee');
        }
    });

    it('has no prize from entry fees once the event is free', () => {
        const form: EventForm = { ...eventFormFromSaved(entryFunded), pricing: 'free' };
        expect(hostedMoney(form).prize).toBe('none');
        expect(changedFields(readEventForm(form).values, entryFunded)).toEqual({
            entryFeeCents: 0,
            prizeFunding: null,
        });
    });

    it.each<[SavedField, Partial<HostedSettings>, string]>([
        ['guaranteeCents', { guaranteeCents: '50.50' }, 'Enter the guaranteed prize in whole dollars'],
        ['guaranteeCents', { guaranteeCents: '100001' }, 'A guaranteed prize can be up to $100,000'],
        ['hostCutBps', { prizeFunding: 'entry_funded', hostCutBps: '51' }, 'Your cut is a whole percent from 0 to 50'],
        [
            'payoutStructure',
            { payoutStructure: ['60.5', '39.5'] },
            'Every paid placement gets a whole percent, at least 1%',
        ],
        [
            'payoutStructure',
            { payoutStructure: ['110', '-10'] },
            'Every paid placement gets a whole percent, at least 1%',
        ],
    ])('refuses a wrong %s, but only while it is asked for', (field, typed, reason) => {
        const saved: SavedDraftFields = { ...guaranteed, entryFeeCents: 500 };
        const before = eventFormFromSaved(saved);
        const form: EventForm = { ...before, hosted: { ...before.hosted, ...typed } };
        const { values, unsaved } = readEventForm(form);
        expect(unsaved).toEqual({ [field]: { reason, isRefused: true } });
        expect(values).not.toHaveProperty(field);
        expect(guaranteeToPay(form)).toBe(field === 'payoutStructure' ? 10_000 : null);
        const hidden = { ...form, hosted: { ...form.hosted, prizeFunding: 'none' } } as const;
        expect(readEventForm(hidden).unsaved).toEqual({});
        expect(readEventForm(switchTo('listed', form)).unsaved).toEqual({});
    });

    it("doesn't save an emptied share as 0%, and doesn't block Next with it", () => {
        const form = eventFormFromSaved(guaranteed);
        const { values, unsaved } = readEventForm({ ...form, hosted: { ...form.hosted, payoutStructure: ['70', ''] } });
        expect(values).not.toHaveProperty('payoutStructure');
        expect(unsaved.payoutStructure?.isRefused).toBe(false);
    });
});

describe('an event hosted before as a new event form', () => {
    beforeEach(() => inBrowserTimezone('America/New_York'));
    afterEach(() => jest.restoreAllMocks());

    const duplicate = (event: Partial<HostedEvent> = {}, address: string | null = null): EventForm =>
        eventFormFromHosted(hostedEvent(event), { hostProfile: 'new-host', address });
    /** What the first save of the new event sends. */
    const firstSave = (form: EventForm) => changedFields(readEventForm(form).values, {});
    const { startsAt: _date, timezone: _browsers, admins: _invited, ...settings } = hostedTournament;

    it('copies every setting, for the host profile the account has now', () => {
        expect(firstSave(duplicate({ noShowMinutes: 0, signupForm: hostedTournament.signupForm ?? {} }))).toEqual({
            ...settings,
            hostProfile: 'new-host',
            name: 'Money Cup',
            description: 'Bring your own controller.',
        });
        expect(readEventForm(duplicate()).unsaved).toEqual({
            startsAt: { reason: "Add a start date too. The time isn't saved without it.", isRefused: false },
        });
    });

    it('copies neither the images nor the date, and keeps the time of day over a clock change', () => {
        const summer = duplicate({ startsAt: '2026-07-10T23:00:00+00:00' });
        const winter = duplicate({ startsAt: '2026-12-11T00:00:00+00:00' });
        for (const form of [summer, winter]) {
            expect(form).toMatchObject({ startDate: '', startTime: '19:00', bannerImg: '', headerImg: '' });
        }
        expect(readEventForm({ ...summer, startDate: '2027-01-15' }).values.startsAt).toBe('2027-01-16T00:00:00.000Z');
    });

    it('keeps what was turned off turned off', () => {
        const form = duplicate({ maxEntrants: null, minEntrants: null, noShowMinutes: null, finalBestOf: null });
        expect(hostedSettings(form)).toMatchObject({
            maxEntrants: { isOn: false },
            minEntrants: { isOn: false },
            noShowMinutes: { isOn: false },
            finalBestOf: { isOn: false },
        });
        expect(readEventForm(form).values).toMatchObject({ maxEntrants: null, noShowMinutes: null });
        expect(hostedSettings(duplicate({ signupForm: { playerFields: [], questions: [] } })).signupForm).toEqual({
            playerFields: [],
            questions: [],
        });
    });

    it('copies only the event admins who accepted', () => {
        const admins = [eventAdmin('Zyphr', 'accepted'), eventAdmin('Late', 'invited'), eventAdmin('No', 'declined')];
        expect(duplicate({ admins }).admins).toEqual(['zyphr']);
    });

    it('only asks players for what the sign-up form still can', () => {
        const signupForm = { playerFields: ['Discord', 'Epic ID'], questions: [] };
        expect(hostedSettings(duplicate({ signupForm })).signupForm.playerFields).toEqual(['Discord']);
    });

    it.each<[string, Partial<HostedEvent['money']>, SavedDraftFields]>([
        [
            'a guarantee with an entry fee',
            { entryFeeCents: 550, prizeFunding: 'guaranteed', guaranteeCents: 4000, payoutStructure: [7000, 3000] },
            { entryFeeCents: 550, prizeFunding: 'guaranteed', guaranteeCents: 4000, payoutStructure: [7000, 3000] },
        ],
        [
            'a prize from the entry fees',
            { entryFeeCents: 1250, prizeFunding: 'entry_funded', hostCutBps: 1500, payoutStructure: [6000, 4000] },
            { entryFeeCents: 1250, prizeFunding: 'entry_funded', hostCutBps: 1500, payoutStructure: [6000, 4000] },
        ],
        [
            'no host cut',
            { entryFeeCents: 500, prizeFunding: 'entry_funded', hostCutBps: 0, payoutStructure: [10_000] },
            { entryFeeCents: 500, prizeFunding: 'entry_funded', hostCutBps: 0, payoutStructure: [10_000] },
        ],
        [
            'a guarantee for a free event',
            { prizeFunding: 'guaranteed', guaranteeCents: 10_000, payoutStructure: [10_000] },
            { entryFeeCents: 0, prizeFunding: 'guaranteed', guaranteeCents: 10_000, payoutStructure: [10_000] },
        ],
    ])('brings back exactly: %s', (_kind, money, saved) => {
        // The API words a fee as text too.
        const entryFee = money.entryFeeCents ? '$5.50' : 'Free';
        expect(firstSave(duplicate({ money: hostedEventMoney(money), entryFee }))).toMatchObject(saved);
    });

    it.each([
        ['passes', { payments: { enabled: true, tiers: [{ name: 'Player Pass', price: '20', capacity: '' }] } }],
        ['a fee that was only text', { entryFee: '$20 at the door' }],
    ])('leaves the entry fee for the host to pick after %s, so it is never free by accident', (_kind, event) => {
        const form = duplicate(event);
        expect(form).toMatchObject({ pricing: '', entryFee: '' });
        expect(firstSave(form)).not.toHaveProperty('entryFeeCents');
    });

    it("fills in a LAN's address without its match, city or timezone, so it has to be picked again", () => {
        const form = duplicate(
            { eventType: 'lan', game: 'Halo', gameKey: 'halo', venue: 'Dayton, OH', lat: 39.76, long: -84.19 },
            '1 Example Plaza, Dayton',
        );
        expect(form).toMatchObject({
            eventType: 'lan',
            game: 'halo',
            address: '1 Example Plaza, Dayton',
            addressPick: null,
            venueTimezone: '',
            city: '',
            state: '',
        });
        expect(firstSave(form)).not.toHaveProperty('startsAt');
    });

    it("doesn't take an older LAN's text for its address", () => {
        expect(duplicate({ eventType: 'lan', venue: 'The old mill, Dayton' }).address).toBe('');
    });

    it("keeps a LAN's time of day at its venue, wherever the browser is", () => {
        const lan = { eventType: 'lan', timezone: 'America/Los_Angeles', startsAt: '2026-07-11T02:00:00+00:00' };
        expect(duplicate(lan, '1 Example Plaza')).toMatchObject({ startDate: '', startTime: '19:00' });
    });

    it("never fills in a LAN's start in the browser's timezone when its venue's isn't known", () => {
        expect(duplicate({ eventType: 'lan' })).toMatchObject({ startDate: '', startTime: '' });
    });

    it('keeps the timezone a tournament was saved with, along with its time of day', () => {
        const form = duplicate({ timezone: 'America/Los_Angeles' });
        expect(form).toMatchObject({ startTime: '16:00', timezone: 'America/Los_Angeles' });
        expect(readEventForm({ ...form, startDate: '2027-01-15' }).values).toMatchObject({
            startsAt: '2027-01-16T00:00:00.000Z',
            timezone: 'America/Los_Angeles',
        });
    });

    it('leaves the type of a league for the host to pick, and keeps the rest', () => {
        const form = duplicate({ eventType: 'league', gameKey: 'halo' });
        expect(form).toMatchObject({ eventType: '', name: 'Money Cup', game: 'halo', startTime: '19:00' });
    });

    it('drops what was picked for another game than a tournament can have now', () => {
        const form = duplicate({ gameKey: 'halo', gameTitleKey: 'infinite', gameModeKey: 'slayer' });
        expect(form).toMatchObject({ gameTitle: '', gameMode: '', ruleset: '' });
        expect(firstSave(form).game).toBe('call_of_duty');
    });
});
