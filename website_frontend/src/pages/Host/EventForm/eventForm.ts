import type { DraftFields, OwnImages, SavedDraftFields } from 'services/eventDrafts';
import { TOURNAMENT_GAME_KEY } from 'utils/hostEvents';
import { formatMoney, parseMoneyInput, toMoneyInput } from 'utils/moneyFormat';
import { browserTimezone, localStartIn, startAt } from 'utils/zonedTime';

// Turns a saved form into the event form's state and back. Everything a saved field needs to be
// shown and typed into is decided here, so the steps never see the API's shapes.

export type SavedField = keyof DraftFields;
export type EventHosting = NonNullable<DraftFields['hosting']>;
export type DraftEventType = NonNullable<DraftFields['eventType']>;
export type Platform = 'pc_allowed' | 'console_only';
export type Region = NonNullable<DraftFields['regions']>[number];
export type SkillLevel = NonNullable<DraftFields['skills']>[number];
type AddressMatch = NonNullable<SavedDraftFields['addressMatch']>;
export type PrizeKind = 'none' | NonNullable<DraftFields['prizeBasis']>;

/** What the host sees and types, saveable or not. '' is a field with nothing in it. */
export type EventForm = {
    hostProfile: string;
    hosting: EventHosting | '';
    eventType: DraftEventType | '';
    name: string;
    externalUrl: string;
    /** What the host picked. A tournament's game is fixed, so this only counts for other types. */
    game: string;
    teamSize: string;
    startDate: string;
    startTime: string;
    /** An online event's, '' until one is saved. Use startTimezone to read the start's. */
    timezone: string;
    /**
     * Where a LAN or convention is held: the last match's, or entered by hand. Apart from `timezone`,
     * so neither kind of event ever starts in the other's.
     */
    venueTimezone: string;
    address: string;
    /** The match picked and the address it was picked for. Use pickedMatch to read it. */
    addressPick: { address: string; match: AddressMatch } | null;
    /** Entered by hand when the address can't be found. */
    city: string;
    state: string;
    /** Only asked for tournaments: everything else always has a last day. */
    runsSeveralDays: boolean;
    lastDay: string;
    description: string;
    bestOf: string;
    gameTitle: string;
    gameMode: string;
    platform: string;
    regions: Region[];
    skills: SkillLevel[];
    pricing: 'free' | 'paid' | '';
    /** Per player, in dollars. Only counts for a paid event. */
    entryFee: string;
    /** A listed event's prize. */
    prizeKind: PrizeKind | '';
    prize: string;
    /** Links to the event's own images, '' for uSync's default. Uploading changes them, never a save. */
    bannerImg: string;
    headerImg: string;
};

/** Why something in the form can't be saved. Only a value the API would refuse is refused. */
export type UnsavedField = { reason: string; isRefused: boolean };
export type UnsavedFields = Partial<Record<SavedField, UnsavedField>>;

/** Fields in neither are kept as they're saved. */
export type EventFormReading = { values: DraftFields; unsaved: UnsavedFields };

// The API's limits (its schemas/brackets.py and schemas/event_drafts.py), so a value it would
// refuse is explained without sending it. It still checks everything itself.
export const MAX_NAME_LENGTH = 80;
export const MAX_DESCRIPTION_LENGTH = 5000;
export const MAX_ADDRESS_LENGTH = 300;
export const MAX_CITY_LENGTH = 100;
const MAX_LINK_LENGTH = 2048;
const MAX_CENTS = 2_147_483_647;
const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;

export const blankEventForm = ({
    hostProfile,
    eventType = '',
    game = '',
}: Pick<EventForm, 'hostProfile'> & Partial<Pick<EventForm, 'eventType' | 'game'>>): EventForm => ({
    hostProfile,
    hosting: '',
    eventType,
    name: '',
    externalUrl: '',
    game,
    teamSize: '',
    startDate: '',
    startTime: '',
    timezone: '',
    venueTimezone: '',
    address: '',
    addressPick: null,
    city: '',
    state: '',
    runsSeveralDays: false,
    lastDay: '',
    description: '',
    bestOf: '',
    gameTitle: '',
    gameMode: '',
    platform: '',
    regions: [],
    skills: [],
    pricing: '',
    entryFee: '',
    prizeKind: '',
    prize: '',
    ...imagesFromSaved({}),
});

export const imagesFromSaved = ({ bannerImg, headerImg }: OwnImages): Pick<EventForm, 'bannerImg' | 'headerImg'> => ({
    bannerImg: bannerImg ?? '',
    headerImg: headerImg ?? '',
});

export const eventFormFromSaved = (saved: SavedDraftFields): EventForm => {
    const isAtVenue = isInPerson({ eventType: saved.eventType ?? '' });
    const savedTimezone = saved.timezone ?? '';
    const match = saved.addressMatch ?? null;
    const venueTimezone = match?.timezone ?? (isAtVenue ? savedTimezone : '');
    const timezone = isAtVenue ? venueTimezone : savedTimezone;
    const start = saved.startsAt ? localStartIn(saved.startsAt, timezone || browserTimezone()) : { date: '', time: '' };
    return {
        hostProfile: saved.hostProfile ?? '',
        hosting: saved.hosting ?? '',
        eventType: saved.eventType ?? '',
        name: saved.name ?? '',
        externalUrl: saved.externalUrl ?? '',
        game: saved.game ?? '',
        teamSize: saved.teamSize ?? '',
        startDate: start.date,
        startTime: start.time,
        timezone: isAtVenue ? '' : savedTimezone,
        venueTimezone,
        address: saved.address ?? '',
        addressPick: match && { address: saved.address ?? '', match },
        city: saved.city ?? '',
        state: saved.state ?? '',
        runsSeveralDays: !!saved.endDate,
        lastDay: saved.endDate ?? '',
        description: saved.description ?? '',
        bestOf: saved.bestOf ? String(saved.bestOf) : '',
        gameTitle: saved.gameTitle ?? '',
        gameMode: saved.gameMode ?? '',
        platform: saved.platform ?? '',
        regions: saved.regions ?? [],
        skills: saved.skills ?? [],
        pricing: savedPricing(saved),
        entryFee: saved.entryFeeCents ? toMoneyInput(saved.entryFeeCents) : '',
        prizeKind: saved.prizeCents === 0 ? 'none' : (saved.prizeBasis ?? ''),
        prize: saved.prizeCents ? toMoneyInput(saved.prizeCents) : '',
        ...imagesFromSaved(saved),
    };
};

const savedPricing = ({ entryFeeCents }: SavedDraftFields): EventForm['pricing'] => {
    if (entryFeeCents === undefined || entryFeeCents === null) return '';
    return entryFeeCents === 0 ? 'free' : 'paid';
};

/** Whether it's held somewhere: it then has an address, and starts in that place's timezone. */
export const isInPerson = ({ eventType }: Pick<EventForm, 'eventType'>): boolean =>
    eventType === 'lan' || eventType === 'convention';

/** The match picked for the address, or null once the address is another one. */
export const pickedMatch = ({ address, addressPick }: EventForm): AddressMatch | null =>
    addressPick && addressPick.address === address.trim() ? addressPick.match : null;

/** The timezone the start is entered in, or '' while it isn't known. */
export const startTimezone = (form: EventForm): string => {
    if (isInPerson(form)) return pickedMatch(form)?.timezone ?? form.venueTimezone;
    return form.timezone || (form.eventType === 'tournament' ? browserTimezone() : '');
};

export const readEventForm = (form: EventForm): EventFormReading => {
    const isTournament = form.eventType === 'tournament';
    const values: DraftFields = {
        hostProfile: form.hostProfile || null,
        hosting: form.hosting || null,
        eventType: form.eventType || null,
        name: form.name.trim() || null,
        game: (isTournament ? TOURNAMENT_GAME_KEY : form.game) || null,
        teamSize: form.teamSize || null,
        description: form.description.trim() ? form.description : null,
        bestOf: form.bestOf ? Number(form.bestOf) : null,
        gameTitle: form.gameTitle || null,
        gameMode: form.gameMode || null,
        platform: form.platform || null,
        regions: form.regions.length > 0 ? form.regions : null,
        skills: form.skills.length > 0 ? form.skills : null,
    };
    const unsaved: UnsavedFields = {};
    const refuse = (field: SavedField, reason: string) => {
        unsaved[field] = { reason, isRefused: true };
    };
    const leaveOut = (field: SavedField, reason: string) => {
        unsaved[field] = { reason, isRefused: false };
    };

    // Hidden from a hosted event, so a problem with it could never be seen or fixed.
    if (form.hosting !== 'hosted') {
        const link = form.externalUrl.trim();
        const problem = link && linkProblem(link);
        if (problem) refuse('externalUrl', problem);
        else values.externalUrl = link || null;

        if (form.prizeKind === 'none') {
            values.prizeCents = 0;
            values.prizeBasis = null;
        } else if (form.prizeKind) {
            values.prizeBasis = form.prizeKind;
            const { cents, problem: prizeProblem } = readAmount(form.prize, 'None');
            if (prizeProblem) refuse('prizeCents', prizeProblem);
            else values.prizeCents = cents;
        }
    }

    if (form.pricing === 'free') {
        values.entryFeeCents = 0;
    } else if (form.pricing === 'paid') {
        // A blank fee is cleared, or one saved as free earlier would stay free.
        const { cents, problem } = readAmount(form.entryFee, 'Free');
        if (problem) refuse('entryFeeCents', problem);
        else values.entryFeeCents = cents;
    }

    const isAtVenue = isInPerson(form);
    if (isAtVenue) {
        values.address = form.address.trim() || null;
        // The API keeps a match's own city, state and timezone.
        if (!pickedMatch(form)) {
            const city = form.city.trim();
            if (/[\d,]/.test(city)) refuse('city', 'Enter only the city, without numbers or commas.');
            else values.city = city || null;
            values.state = form.state || null;
            values.timezone = form.venueTimezone || null;
        }
    }

    const timezone = startTimezone(form);
    if (isAtVenue && !timezone) {
        // Saved as a moment in some other timezone, it would be another time of day at the venue.
        values.startsAt = null;
    } else if (!form.startDate && !form.startTime) {
        values.startsAt = null;
        if (!isAtVenue) values.timezone = form.timezone || null;
    } else if (!form.startTime) {
        leaveOut('startsAt', "Add a start time too. The date isn't saved without it.");
    } else if (!form.startDate) {
        leaveOut('startsAt', "Add a start date too. The time isn't saved without it.");
    } else if (dayProblem(form.startDate)) {
        refuse('startsAt', dayProblem(form.startDate));
    } else if (timezone) {
        values.startsAt = startAt({ date: form.startDate, time: form.startTime }, timezone);
        if (!isAtVenue) values.timezone = timezone;
    }

    if (isTournament && !form.runsSeveralDays) values.endDate = null;
    else if (dayProblem(form.lastDay)) refuse('endDate', dayProblem(form.lastDay));
    else if (isTournament && !form.lastDay) leaveOut('endDate', 'Add the last day.');
    else values.endDate = form.lastDay || null;

    return { values, unsaved };
};

/** The values that differ from what's saved, with a null for each one that was emptied. */
export const changedFields = (values: DraftFields, saved: SavedDraftFields): DraftFields => {
    const changed = pickFields(values, (field) => !isSameValue(field, values[field], saved[field]));
    // Alone, the timezone would make the saved start another time of day.
    if ('timezone' in changed && !('startsAt' in values) && saved.startsAt) delete changed.timezone;
    // Together, or the local time couldn't be worked out again on another device.
    return 'startsAt' in changed && 'timezone' in values ? { ...changed, timezone: values.timezone } : changed;
};

export const keysIn = <Fields extends object>(fields: Fields): Extract<keyof Fields, string>[] =>
    Object.keys(fields).filter((key): key is Extract<keyof Fields, string> => key in fields);

/** Copies one field, so both sides keep its own type. */
export const copyField = <Fields, Field extends keyof Fields>(from: Fields, to: Fields, field: Field): void => {
    to[field] = from[field];
};

export const pickFields = (fields: DraftFields, isPicked: (field: SavedField) => boolean): DraftFields => {
    const picked: DraftFields = {};
    keysIn(fields)
        .filter(isPicked)
        .forEach((field) => copyField(fields, picked, field));
    return picked;
};

export const isSameValue = (field: SavedField, one: unknown, other: unknown): boolean =>
    // The API writes the same moment differently than toISOString does.
    field === 'startsAt' && typeof one === 'string' && typeof other === 'string'
        ? Date.parse(one) === Date.parse(other)
        : JSON.stringify(one ?? null) === JSON.stringify(other ?? null);

const isFullHttpsLink = (link: string): boolean => {
    try {
        return /^https:\/\/\S+$/i.test(link) && new URL(link).hostname.includes('.');
    } catch {
        return false;
    }
};

const linkProblem = (link: string): string => {
    if (!isFullHttpsLink(link)) return 'Enter a full link that starts with https://.';
    return link.length > MAX_LINK_LENGTH ? `Use a link of up to ${MAX_LINK_LENGTH} characters.` : '';
};

/** `insteadOfZero` is the choice that says the amount is $0. */
const readAmount = (text: string, insteadOfZero: string): { cents: number | null; problem: string } => {
    if (!text.trim()) return { cents: null, problem: '' };
    const cents = parseMoneyInput(text);
    if (cents === null) return { cents, problem: 'Enter an amount in dollars, like 25 or 25.50.' };
    if (cents === 0) return { cents, problem: `Enter an amount above $0, or pick ${insteadOfZero}.` };
    return { cents, problem: cents > MAX_CENTS ? `Enter an amount of up to ${formatMoney(MAX_CENTS)}.` : '' };
};

const dayProblem = (day: string): string => {
    const year = Number(day.split('-')[0]);
    return day && (year < FIRST_YEAR || year > LAST_YEAR) ? `Pick a date between ${FIRST_YEAR} and ${LAST_YEAR}.` : '';
};
