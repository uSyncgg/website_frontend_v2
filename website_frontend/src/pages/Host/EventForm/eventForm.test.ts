import type { SavedDraftFields } from 'services/eventDrafts';
import { blankEventForm, changedFields, eventFormFromSaved, readEventForm } from './eventForm';
import type { EventForm } from './eventForm';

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
        ['a hosted tournament', { ...listedTournament, hosting: 'hosted' }],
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
        expect(changedFields(values, listedTournament)).toEqual({ hosting: 'hosted' });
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
        expect(changedFields(values, listedTournament)).toEqual({ hosting: 'hosted' });
    });
});

it('starts a form with only what came from the page the host was on', () => {
    const { values } = readEventForm(blankEventForm({ hostProfile: 'hostpub', eventType: 'lan', game: 'halo' }));
    expect(changedFields(values, {})).toEqual({ hostProfile: 'hostpub', eventType: 'lan', game: 'halo' });
});
