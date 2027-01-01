import type { ConversionForm, ConversionStart, ListingToEdit } from 'services/events';
import { formatMoney } from 'utils/moneyFormat';
import { eventFormFromSaved, isAsked, readEventForm } from '../EventForm/eventForm';
import type { EventForm } from '../EventForm/eventForm';
import { guaranteeToPay, hostedMoney, missingEntryFee } from '../EventForm/eventFormMoney';
import { pickFields } from '../EventForm/savedFields';
import type { UnsavedFields } from '../EventForm/savedFields';

// The event form's state for converting a listed event to hosted, and what it sends.

type ListedFacts = Pick<ListingToEdit, 'eventType' | 'game'>;

/** `hostProfile` is who the event is hosted by from then on. */
export const conversionFormFrom = (
    { prizeCents: _advertised, prizeBasis: _alsoAdvertised, ...start }: ConversionStart,
    { eventType, game }: ListedFacts,
    hostProfile: string,
): EventForm => eventFormFromSaved({ ...start, hosting: 'hosted', eventType, game, hostProfile });

// The API refuses any other. Listed one by one, so the type check notices when it takes a new one.
const SENT: Record<Exclude<keyof ConversionForm, 'entryFee'>, true> = {
    hostProfile: true,
    teamSize: true,
    gameTitle: true,
    gameMode: true,
    ruleset: true,
    platform: true,
    restrictions: true,
    format: true,
    bestOf: true,
    finalBestOf: true,
    maxEntrants: true,
    minEntrants: true,
    noShowMinutes: true,
    signupForm: true,
    admins: true,
    entryFeeCents: true,
    prizeFunding: true,
    prize: true,
    guaranteeCents: true,
    hostCutBps: true,
    payoutStructure: true,
};

/** What to send, and what has to be fixed first. */
export const readConversionForm = (form: EventForm): { values: ConversionForm; problems: UnsavedFields } => {
    const { values, unsaved } = readEventForm(form);
    const problems = { ...unsaved };
    // The API takes it as free, which has to be the host's own choice.
    const noEntryFee = missingEntryFee(form);
    if (noEntryFee) problems.entryFeeCents = { reason: noEntryFee, isRefused: false };
    return { values: pickFields(values, (field) => field in SENT && isAsked(form, field)), problems };
};

/** The prize the listing promises, or null if it doesn't promise money. Its page shows any fee bullets instead. */
export const advertisedPrize = (
    { prizeCents, prizeBasis }: ConversionStart,
    feeBullets: readonly string[],
): string | null => {
    if (!prizeCents || feeBullets.length > 0) return null;
    const amount = `a ${formatMoney(prizeCents, { wholeDollars: true })} prize pool`;
    return prizeBasis ? `${amount}, ${BASIS[prizeBasis]}` : amount;
};

const BASIS: Record<NonNullable<ConversionStart['prizeBasis']>, string> = {
    guaranteed: 'guaranteed',
    entrant_based: 'based on entrants',
};

/** Tells the host when players won't get the prize the listing promises. Null while the new one isn't filled in. */
export const changedPrizeWarning = (
    start: ConversionStart,
    feeBullets: readonly string[],
    form: EventForm,
): string | null => {
    const promised = advertisedPrize(start, feeBullets);
    const { prize } = hostedMoney(form);
    const guarantee = guaranteeToPay(form);
    if (!promised) return null;
    const listed = `Your listing says ${promised}.`;
    if (prize === 'none') return `${listed} Once it's converted, the event has no prize money.`;
    if (prize === 'entry_funded') {
        return `${listed} Once it's converted, the prize comes from the entry fees, so it depends on how many enter.`;
    }
    if (guarantee === null || guarantee === start.prizeCents) return null;
    return `${listed} Once it's converted, it's ${formatMoney(guarantee, { wholeDollars: true })}, guaranteed by you.`;
};
