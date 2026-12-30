import type { HostedEvent } from 'services/brackets';
import type { DraftFields, OwnImages, SavedDraftFields } from 'services/eventDrafts';
import type { FieldError } from 'utils/apiError';
import { blankPrizeMoney, eventMoneyProblems } from 'utils/eventPool';
import type { EventMoneyForm, EventMoneyProblems } from 'utils/eventPool';
import { POSTABLE_EVENT_TYPES, TOURNAMENT_GAME_KEY } from 'utils/hostEvents';
import { formatMoney, parseMoneyInput, toMoneyInput } from 'utils/moneyFormat';
import { browserTimezone, localStartIn, startAt } from 'utils/zonedTime';
import { HOSTED_DEFAULTS, PLAYER_FIELD_OPTIONS } from '../hostedEventDefaults';
import type { SignupForm } from '../hostedEventDefaults';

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

/** A number the host can turn off, and what's in its input either way. */
export type OptionalNumber = { isOn: boolean; text: string };

/** What only a hosted event has and starts with a default for, by the API's names. */
export type HostedSettings = {
    format: string;
    finalBestOf: OptionalNumber;
    maxEntrants: OptionalNumber;
    minEntrants: OptionalNumber;
    noShowMinutes: OptionalNumber;
    signupForm: SignupForm;
    /** Use hostedMoney to read this and the prize settings below. */
    prizeFunding: EventMoneyForm['prize'];
    /** In whole dollars. */
    guaranteeCents: string;
    /** In whole percents, as each share of the payout structure is. */
    hostCutBps: string;
    payoutStructure: string[];
};

/** What the host sees and types, saveable or not. '' is a field with nothing in it. */
export type EventForm = {
    hostProfile: string;
    hosting: EventHosting | '';
    eventType: DraftEventType | '';
    /** Whether switching to hosted took its type, which is explained until the host picks another. Isn't saved. */
    hasLostConvention: boolean;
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
    /** '' until the host picks one. A hosted event has a default, so use bestOfFor to read its. */
    bestOf: string;
    gameTitle: string;
    gameMode: string;
    ruleset: string;
    /** As bestOf: use platformFor to read a hosted event's. */
    platform: string;
    regions: Region[];
    skills: SkillLevel[];
    /** One the host hasn't typed in yet is ''. It isn't saved. */
    restrictions: string[];
    /** The profile ids of the event admins to invite. */
    admins: string[];
    /**
     * Only what the host or an earlier save has settled, so that a default is never saved for a listed
     * event. Use hostedSettings to read them.
     */
    hosted: Partial<HostedSettings>;
    pricing: 'free' | 'paid' | '';
    /** Per player, in dollars. Only counts for a paid event. */
    entryFee: string;
    /** A listed event's prize. */
    prizeKind: PrizeKind | '';
    prize: string;
    /** A hosted event's prize that isn't money. Only counts while it has no prize money. */
    prizeDescription: string;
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
export const MAX_PRIZE_DESCRIPTION_LENGTH = 200;
export const MAX_EVENT_ADMINS = 10;
const ENTRANT_LIMIT = { min: 2, max: 1024 };
const NO_SHOW_MINUTES = { min: 0, max: 240 };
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
    hasLostConvention: false,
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
    ruleset: '',
    platform: '',
    regions: [],
    skills: [],
    restrictions: [],
    admins: [],
    hosted: {},
    pricing: '',
    entryFee: '',
    prizeKind: '',
    prize: '',
    prizeDescription: '',
    ...imagesFromSaved({}),
});

export const imagesFromSaved = ({ bannerImg, headerImg }: OwnImages): Pick<EventForm, 'bannerImg' | 'headerImg'> => ({
    bannerImg: bannerImg ?? '',
    headerImg: headerImg ?? '',
});

export const eventFormFromSaved = (saved: SavedDraftFields): EventForm => {
    const isAtVenue = startsAtVenue({ eventType: saved.eventType ?? '' });
    const savedTimezone = saved.timezone ?? '';
    const match = saved.addressMatch ?? null;
    const venueTimezone = match?.timezone ?? (isAtVenue ? savedTimezone : '');
    const timezone = isAtVenue ? venueTimezone : savedTimezone;
    const start = saved.startsAt ? localStartIn(saved.startsAt, timezone || browserTimezone()) : { date: '', time: '' };
    return {
        hostProfile: saved.hostProfile ?? '',
        hosting: saved.hosting ?? '',
        eventType: saved.eventType ?? '',
        hasLostConvention: false,
        name: saved.name ?? '',
        externalUrl: saved.externalUrl ?? '',
        // A tournament's was never picked, so it can't become a LAN's.
        game: saved.eventType === 'tournament' ? '' : (saved.game ?? ''),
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
        bestOf: pickedBeyondDefault(saved, 'bestOf'),
        gameTitle: saved.gameTitle ?? '',
        gameMode: saved.gameMode ?? '',
        ruleset: saved.ruleset ?? '',
        platform: pickedBeyondDefault(saved, 'platform'),
        regions: saved.regions ?? [],
        skills: saved.skills ?? [],
        restrictions: saved.restrictions ?? [],
        admins: saved.admins ?? [],
        hosted: hostedFromSaved(saved),
        pricing: savedPricing(saved),
        entryFee: saved.entryFeeCents ? toMoneyInput(saved.entryFeeCents) : '',
        prizeKind: saved.prizeCents === 0 ? 'none' : (saved.prizeBasis ?? ''),
        prize: saved.prizeCents ? toMoneyInput(saved.prizeCents) : '',
        prizeDescription: saved.prize ?? '',
        ...imagesFromSaved(saved),
    };
};

/**
 * A new event's form, filled in from one hosted before. The date and images are left out, and so is
 * anything a new event can't have. `address` is the event's own as its host typed it, if it has one.
 */
export const eventFormFromHosted = (
    event: HostedEvent,
    { hostProfile, address }: { hostProfile: string; address: string | null },
): EventForm => {
    const eventType = POSTABLE_EVENT_TYPES.find((type) => type === event.eventType) ?? null;
    // Older tournaments can be for another game, and the form has no field to change its picks in.
    const hasOtherGame = eventType === 'tournament' && event.gameKey !== TOURNAMENT_GAME_KEY;
    const { playerFields = [], questions = [] } = event.signupForm;
    const { prizeFunding, guaranteeCents, hostCutBps, payoutStructure } = event.money;
    const form = eventFormFromSaved({
        hostProfile,
        hosting: 'hosted',
        eventType,
        name: event.name,
        description: event.description,
        game: event.gameKey,
        gameTitle: hasOtherGame ? null : event.gameTitleKey,
        gameMode: hasOtherGame ? null : event.gameModeKey,
        ruleset: hasOtherGame ? null : event.ruleset?.key,
        teamSize: event.teamSize,
        platform: event.platform,
        restrictions: event.restrictions,
        format: event.format,
        bestOf: event.bestOf,
        finalBestOf: event.finalBestOf,
        maxEntrants: event.maxEntrants,
        minEntrants: event.minEntrants,
        noShowMinutes: event.noShowMinutes,
        signupForm: { playerFields: playerFields.filter((field) => PLAYER_FIELD_OPTIONS.includes(field)), questions },
        admins: event.admins.filter(({ status }) => status === 'accepted').map(({ public_id }) => public_id),
        address,
        // A LAN's comes with the match picked for its address.
        timezone: eventType === 'tournament' ? event.timezone : null,
        entryFeeCents: whyFeeNotCopied(event) ? null : (event.money.entryFeeCents ?? 0),
        prizeFunding: PRIZE_FUNDINGS.find((funding) => funding === prizeFunding),
        guaranteeCents,
        hostCutBps,
        payoutStructure,
        prize: event.prize,
    });
    const timezone = localTimezoneOf(event);
    return { ...form, startTime: timezone ? localStartIn(event.startsAt, timezone).time : '' };
};

const PRIZE_FUNDINGS = ['guaranteed', 'entry_funded'] as const;

/**
 * The timezone a hosted event's time of day is in, or null if nobody can say: an older LAN's venue has
 * none, and the browser can be anywhere.
 */
export const localTimezoneOf = ({ timezone, eventType }: Pick<HostedEvent, 'timezone' | 'eventType'>): string | null =>
    timezone ?? (eventType === 'lan' ? null : browserTimezone());

/** Why a new event can't start with an earlier one's entry fee, or null if it can. */
export const whyFeeNotCopied = ({
    payments,
    money,
    entryFee,
}: Pick<HostedEvent, 'payments' | 'money' | 'entryFee'>): 'sold passes' | 'only text' | null => {
    if (payments.enabled) return 'sold passes';
    // As text it's one uSync didn't collect, and only "Free" says there was none.
    return !money.entryFeeCents && !['', 'Free'].includes(entryFee.trim()) ? 'only text' : null;
};

/**
 * A hosted event's default counts as not picked: it's saved without the host choosing it, and would
 * become a listed event's if they switch.
 */
const pickedBeyondDefault = (saved: SavedDraftFields, field: 'bestOf' | 'platform'): string => {
    const value = saved[field] ?? '';
    return saved.hosting === 'hosted' && value === HOSTED_DEFAULTS[field] ? '' : String(value);
};

const optionalNumber = (saved: number | null | undefined, whenOff: number): OptionalNumber => ({
    isOn: typeof saved === 'number',
    text: String(saved ?? whenOff),
});

const hostedFromSaved = (saved: SavedDraftFields): Partial<HostedSettings> => {
    const settled: Partial<HostedSettings> = {};
    if (saved.format) settled.format = saved.format;
    if (saved.finalBestOf) settled.finalBestOf = optionalNumber(saved.finalBestOf, HOSTED_DEFAULTS.finalBestOf);
    if (saved.minEntrants) settled.minEntrants = optionalNumber(saved.minEntrants, HOSTED_DEFAULTS.minEntrants);
    // Turned off and never saved look the same. The format can't be cleared, so with one saved, the
    // others were saved too.
    for (const field of ['maxEntrants', 'noShowMinutes'] as const) {
        const isSaved = typeof saved[field] === 'number';
        if (isSaved || saved.format) settled[field] = optionalNumber(saved[field], HOSTED_DEFAULTS[field]);
    }
    if (saved.signupForm) {
        const { playerFields = [], questions = [] } = saved.signupForm;
        settled.signupForm = { playerFields, questions };
    }
    if (saved.prizeFunding) settled.prizeFunding = saved.prizeFunding;
    if (saved.guaranteeCents) settled.guaranteeCents = toMoneyInput(saved.guaranteeCents, { wholeDollars: true });
    if (typeof saved.hostCutBps === 'number') settled.hostCutBps = percentText(saved.hostCutBps);
    if (saved.payoutStructure) settled.payoutStructure = saved.payoutStructure.map(percentText);
    return settled;
};

const percentText = (basisPoints: number): string => String(basisPoints / 100);

/** What a hosted event has: what's settled, and the defaults for the rest. */
export const hostedSettings = ({ hosted }: Pick<EventForm, 'hosted'>): HostedSettings => ({
    ...defaultPrizeMoney(),
    format: HOSTED_DEFAULTS.format,
    finalBestOf: optionalNumber(null, HOSTED_DEFAULTS.finalBestOf),
    maxEntrants: optionalNumber(HOSTED_DEFAULTS.maxEntrants, HOSTED_DEFAULTS.maxEntrants),
    minEntrants: optionalNumber(null, HOSTED_DEFAULTS.minEntrants),
    noShowMinutes: optionalNumber(HOSTED_DEFAULTS.noShowMinutes, HOSTED_DEFAULTS.noShowMinutes),
    signupForm: HOSTED_DEFAULTS.signupForm,
    ...hosted,
});

const defaultPrizeMoney = (): Pick<
    HostedSettings,
    'prizeFunding' | 'guaranteeCents' | 'hostCutBps' | 'payoutStructure'
> => {
    const { prize, guarantee, hostCut, split } = blankPrizeMoney();
    return { prizeFunding: prize, guaranteeCents: guarantee, hostCutBps: hostCut, payoutStructure: split };
};

/** A hosted event's entry fee and prize money, as typed. */
export const hostedMoney = (form: EventForm): EventMoneyForm => {
    const { prizeFunding, guaranteeCents, hostCutBps, payoutStructure } = hostedSettings(form);
    return {
        fee: form.entryFee,
        // A free event has no entry fees to pay a prize from.
        prize: prizeFunding === 'entry_funded' && form.pricing === 'free' ? 'none' : prizeFunding,
        guarantee: guaranteeCents,
        hostCut: hostCutBps,
        split: payoutStructure,
    };
};

const hostedMoneyProblems = (form: EventForm): EventMoneyProblems =>
    eventMoneyProblems(hostedMoney(form), { chargesEntryFee: form.pricing === 'paid' });

/**
 * What's wrong with the amounts typed for a hosted event, saveable or not, so the host knows at once
 * why there's no preview. One that's still empty isn't wrong yet.
 */
export const hostedMoneyWarnings = (form: EventForm): Partial<Record<SavedField, string>> => {
    if (form.hosting !== 'hosted') return {};
    const { guarantee, split } = hostedMoney(form);
    const problems = hostedMoneyProblems(form);
    return {
        entryFeeCents: form.entryFee.trim() ? problems.fee : undefined,
        guaranteeCents: guarantee.trim() ? problems.guarantee : undefined,
        hostCutBps: problems.hostCut,
        payoutStructure: split.every((share) => share.trim()) ? problems.split : undefined,
    };
};

/** What publishing takes from the host's wallet, or null if that's nothing or isn't known yet. */
export const guaranteeToPay = (form: EventForm): number | null => {
    const { prize, guarantee } = hostedMoney(form);
    if (form.hosting !== 'hosted' || prize !== 'guaranteed' || hostedMoneyProblems(form).guarantee) return null;
    return parseMoneyInput(guarantee);
};

/**
 * Why a saved form can't be published that the API doesn't say: it publishes a hosted event without
 * an entry fee as free, though its host never picked that.
 */
export const unpickedEntryFee = ({ hosting, entryFeeCents }: SavedDraftFields): FieldError | null =>
    hosting === 'hosted' && typeof entryFeeCents !== 'number'
        ? { field: 'entryFeeCents', message: "Pick Free or Paid, and add the entry fee if it's paid." }
        : null;

/** The best of its matches have, '' while a listed event has none. */
export const bestOfFor = ({ hosting, bestOf }: Pick<EventForm, 'hosting' | 'bestOf'>): string =>
    bestOf || (hosting === 'hosted' ? String(HOSTED_DEFAULTS.bestOf) : '');

export const platformFor = ({ hosting, platform }: Pick<EventForm, 'hosting' | 'platform'>): string =>
    platform || (hosting === 'hosted' ? HOSTED_DEFAULTS.platform : '');

/** The game it's for: a tournament's is fixed, whatever the host picked for another type. */
export const gameOf = ({ eventType, game }: Pick<EventForm, 'eventType' | 'game'>): string =>
    eventType === 'tournament' ? TOURNAMENT_GAME_KEY : game;

const savedPricing = ({ entryFeeCents }: SavedDraftFields): EventForm['pricing'] => {
    if (entryFeeCents === undefined || entryFeeCents === null) return '';
    return entryFeeCents === 0 ? 'free' : 'paid';
};

/** Whether it's held somewhere: it then has an address, and starts in that place's timezone. */
export const isInPerson = ({ eventType }: Pick<EventForm, 'eventType'>): boolean =>
    eventType === 'lan' || eventType === 'convention';

/**
 * Whether its start is a venue's local time. One without a type is a convention that was switched to
 * hosted: until the host picks another type, its start and timezone have to stay the venue's.
 */
const startsAtVenue = (form: Pick<EventForm, 'eventType'>): boolean => isInPerson(form) || form.eventType === '';

/** Whether this kind and type of event asks for a field, by the API's name. */
export const isAsked = (form: EventForm, field: string): boolean =>
    new Map<string, (form: EventForm) => boolean>(Object.entries(ASKED_WHEN)).get(field)?.(form) ?? true;

const isListed = ({ hosting }: EventForm): boolean => hosting === 'listed';
const isHosted = ({ hosting }: EventForm): boolean => hosting === 'hosted';
const isTournament = ({ eventType }: EventForm): boolean => eventType === 'tournament';
const isListedTournament = (form: EventForm): boolean => isListed(form) && isTournament(form);
const hasStart = (form: EventForm): boolean => isTournament(form) || isInPerson(form);

/** The fields not every event has. */
const ASKED_WHEN: Partial<Record<SavedField, (form: EventForm) => boolean>> = {
    externalUrl: isListed,
    game: ({ eventType }) => eventType === 'lan',
    teamSize: (form) => isTournament(form) || form.eventType === 'lan',
    address: isInPerson,
    city: isInPerson,
    state: isInPerson,
    startsAt: hasStart,
    timezone: hasStart,
    endDate: (form) => isListed(form) && (isInPerson(form) || (isTournament(form) && form.runsSeveralDays)),
    gameTitle: (form) => isHosted(form) || isListedTournament(form),
    gameMode: (form) => isHosted(form) || isListedTournament(form),
    bestOf: (form) => isHosted(form) || isListedTournament(form),
    platform: (form) => isTournament(form) && form.hosting !== '',
    regions: isListedTournament,
    skills: isListedTournament,
    ruleset: isHosted,
    restrictions: isHosted,
    format: isHosted,
    finalBestOf: isHosted,
    maxEntrants: isHosted,
    minEntrants: isHosted,
    noShowMinutes: isHosted,
    signupForm: isHosted,
    admins: isHosted,
    prizeBasis: (form) => !isHosted(form),
    prizeCents: (form) => !isHosted(form) && form.prizeKind !== '' && form.prizeKind !== 'none',
    prizeFunding: isHosted,
    prize: (form) => isHosted(form) && hostedMoney(form).prize === 'none',
    guaranteeCents: (form) => isHosted(form) && hostedMoney(form).prize === 'guaranteed',
    hostCutBps: (form) => isHosted(form) && hostedMoney(form).prize === 'entry_funded',
    payoutStructure: (form) => isHosted(form) && hostedMoney(form).prize !== 'none',
};

/** The match picked for the address, or null once the address is another one. */
export const pickedMatch = ({ address, addressPick }: EventForm): AddressMatch | null =>
    addressPick && addressPick.address === address.trim() ? addressPick.match : null;

/** The timezone the start is entered in, or '' while it isn't known. */
export const startTimezone = (form: EventForm): string => {
    if (startsAtVenue(form)) return pickedMatch(form)?.timezone ?? form.venueTimezone;
    return form.timezone || (form.eventType === 'tournament' ? browserTimezone() : '');
};

export const readEventForm = (form: EventForm): EventFormReading => {
    const restrictions = form.restrictions.map((restriction) => restriction.trim()).filter(Boolean);
    const values: DraftFields = {
        hostProfile: form.hostProfile || null,
        hosting: form.hosting || null,
        eventType: form.eventType || null,
        name: form.name.trim() || null,
        game: gameOf(form) || null,
        teamSize: form.teamSize || null,
        description: form.description.trim() ? form.description : null,
        bestOf: bestOfFor(form) ? Number(bestOfFor(form)) : null,
        gameTitle: form.gameTitle || null,
        gameMode: form.gameMode || null,
        ruleset: form.ruleset || null,
        platform: platformFor(form) || null,
        regions: form.regions.length > 0 ? form.regions : null,
        skills: form.skills.length > 0 ? form.skills : null,
        restrictions: restrictions.length > 0 ? restrictions : null,
        admins: form.admins.length > 0 ? form.admins : null,
        prize: hostedMoney(form).prize === 'none' ? form.prizeDescription.trim() || null : null,
        address: form.address.trim() || null,
    };
    const unsaved: UnsavedFields = {};
    const refuse = (field: SavedField, reason: string) => {
        unsaved[field] = { reason, isRefused: true };
    };
    const leaveOut = (field: SavedField, reason: string) => {
        unsaved[field] = { reason, isRefused: false };
    };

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

    const hosted = readHostedSettings(form);
    keysIn(hosted.values)
        .filter((field) => isHosted(form) || field in form.hosted)
        .forEach((field) => copyField(hosted.values, values, field));
    Object.assign(unsaved, hosted.unsaved);

    if (form.pricing === 'free') {
        values.entryFeeCents = 0;
    } else if (form.pricing === 'paid') {
        // A blank fee is cleared, or one saved as free earlier would stay free.
        const { cents, problem } = readAmount(form.entryFee, 'Free');
        if (problem) refuse('entryFeeCents', (isHosted(form) && hostedMoneyProblems(form).fee) || problem);
        else values.entryFeeCents = cents;
    }

    const isAtVenue = startsAtVenue(form);
    // The API keeps a match's own city, state and timezone.
    if (!pickedMatch(form)) {
        const city = form.city.trim();
        if (!/[\d,]/.test(city)) values.city = city || null;
        else refuse('city', 'Enter only the city, without numbers or commas.');
        values.state = form.state || null;
        if (isAtVenue) values.timezone = form.venueTimezone || null;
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

    if (isTournament(form) && !form.runsSeveralDays) values.endDate = null;
    else if (dayProblem(form.lastDay)) refuse('endDate', dayProblem(form.lastDay));
    else if (isTournament(form) && !form.lastDay) leaveOut('endDate', 'Add the last day.');
    else values.endDate = form.lastDay || null;

    // What this kind of event doesn't ask for is saved too, as it may have been typed just before a switch.
    // Only a problem with it is left out: it could never be seen or fixed.
    return { values, unsaved: pickFields(unsaved, (field) => isAsked(form, field)) };
};

/** Every hosted setting, whether or not it's settled. */
const readHostedSettings = (form: EventForm): EventFormReading => {
    const settings = hostedSettings(form);
    const values: DraftFields = {
        format: settings.format,
        signupForm: {
            playerFields: settings.signupForm.playerFields,
            // In the API's order, since what's saved is compared as text.
            questions: settings.signupForm.questions
                .filter(({ label }) => label.trim())
                .map(({ label, type, options, required }) => ({ label, type, options, required })),
        },
    };
    const unsaved: UnsavedFields = {};
    const readNumber = (
        field: 'maxEntrants' | 'minEntrants' | 'noShowMinutes',
        { min, max }: { min: number; max: number },
        reason: string,
    ) => {
        const { isOn, text } = settings[field];
        const number = Number(text);
        if (!isOn) values[field] = null;
        // Cleared, it would be saved as turned off.
        else if (!text.trim()) unsaved[field] = { reason, isRefused: false };
        else if (Number.isInteger(number) && number >= min && number <= max) values[field] = number;
        else unsaved[field] = { reason, isRefused: true };
    };
    readNumber('maxEntrants', ENTRANT_LIMIT, 'Enter a whole number from 2 to 1,024, or tick "No cap".');
    readNumber('minEntrants', ENTRANT_LIMIT, 'Enter a whole number from 2 to 1,024.');
    readNumber('noShowMinutes', NO_SHOW_MINUTES, 'Enter a whole number from 0 to 240, or turn the timer off.');

    const { isOn: hasFinalBestOf, text: finalBestOf } = settings.finalBestOf;
    if (!hasFinalBestOf) values.finalBestOf = null;
    else if (finalBestOf !== bestOfFor(form)) values.finalBestOf = Number(finalBestOf);
    else {
        const reason = 'Pick a different best of for the finals, or untick the box.';
        unsaved.finalBestOf = { reason, isRefused: true };
    }
    const prizeMoney = readPrizeMoney(form);
    return { values: { ...values, ...prizeMoney.values }, unsaved: { ...unsaved, ...prizeMoney.unsaved } };
};

/** The prize money, and what's settled for the ways to pay it that aren't picked: the API ignores those. */
const readPrizeMoney = (form: EventForm): EventFormReading => {
    const money = hostedMoney(form);
    const { prize, guarantee, hostCut, split } = money;
    const values: DraftFields = { prizeFunding: prize === 'none' ? null : prize };
    const unsaved: UnsavedFields = {};
    const read = <Field extends 'guaranteeCents' | 'hostCutBps' | 'payoutStructure'>(
        field: Field,
        problem: UnsavedField | null,
        value: DraftFields[Field],
    ) => {
        if (!isAsked(form, field) && !(field in form.hosted)) return;
        if (problem) unsaved[field] = problem;
        else values[field] = value;
    };
    const refusal = (reason: string | undefined): UnsavedField | null => (reason ? { reason, isRefused: true } : null);
    const problemIf = (paidBy: EventMoneyForm['prize']) =>
        eventMoneyProblems({ ...money, prize: paidBy }, { chargesEntryFee: false });

    const hasGuarantee = guarantee.trim() !== '';
    read(
        'guaranteeCents',
        hasGuarantee ? refusal(problemIf('guaranteed').guarantee) : null,
        hasGuarantee ? parseMoneyInput(guarantee) : null,
    );
    read('hostCutBps', refusal(problemIf('entry_funded').hostCut), Number(hostCut) * 100);
    read(
        'payoutStructure',
        shareProblem(split),
        split.map((share) => Number(share) * 100),
    );
    return { values, unsaved };
};

/** Shares that only don't add up or go down yet can be saved: publishing checks that. */
const shareProblem = (split: string[]): UnsavedField | null => {
    const isPercent = (share: string) => Number.isInteger(Number(share)) && Number(share) >= 0 && Number(share) <= 100;
    if (split.every((share) => share.trim() && isPercent(share))) return null;
    return {
        reason: 'Every paid placement gets a whole percent, at least 1%',
        isRefused: !split.every(isPercent),
    };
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

export const pickFields = <Fields extends Partial<Record<SavedField, unknown>>>(
    fields: Fields,
    isPicked: (field: keyof Fields) => boolean,
): Partial<Fields> => {
    const picked: Partial<Fields> = {};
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
