import type { DraftFields, SavedDraftFields } from 'services/eventDrafts';
import type { FieldError } from 'utils/apiError';
import { blankPrizeMoney, eventMoneyProblems, isWholePercent, SHARE_PROBLEM } from 'utils/eventPool';
import type { EventMoneyForm, EventMoneyProblems } from 'utils/eventPool';
import { formatMoney, parseMoneyInput, toMoneyInput } from 'utils/moneyFormat';
import type { EventForm, HostedSettings } from './eventForm';
import type { EventFormReading, SavedField, UnsavedField, UnsavedFields } from './savedFields';

// The event form's entry fee and prize. A listed event's prize and a hosted one's are apart, in the
// form and as they're saved, so switching between the two never makes one the other.

type PrizeMoneyField = 'guaranteeCents' | 'hostCutBps' | 'payoutStructure';
type HostedPrizeMoney = Pick<HostedSettings, 'prizeFunding' | PrizeMoneyField>;

// As the API's (its schemas/brackets.py and schemas/event_drafts.py).
export const MAX_PRIZE_DESCRIPTION_LENGTH = 200;
const MAX_CENTS = 2_147_483_647;

export const moneyFromSaved = (
    saved: SavedDraftFields,
): Pick<EventForm, 'pricing' | 'entryFee' | 'prizeKind' | 'prize' | 'prizeDescription'> => ({
    pricing: savedPricing(saved),
    entryFee: saved.entryFeeCents ? toMoneyInput(saved.entryFeeCents) : '',
    prizeKind: saved.prizeCents === 0 ? 'none' : (saved.prizeBasis ?? ''),
    prize: saved.prizeCents ? toMoneyInput(saved.prizeCents) : '',
    prizeDescription: saved.prize ?? '',
});

const savedPricing = ({ entryFeeCents }: SavedDraftFields): EventForm['pricing'] => {
    if (entryFeeCents === undefined || entryFeeCents === null) return '';
    return entryFeeCents === 0 ? 'free' : 'paid';
};

/** Only what's settled, as EventForm's `hosted` keeps it. */
export const hostedPrizeMoneyFromSaved = (saved: SavedDraftFields): Partial<HostedPrizeMoney> => {
    const settled: Partial<HostedPrizeMoney> = {};
    if (saved.prizeFunding) settled.prizeFunding = saved.prizeFunding;
    if (saved.guaranteeCents) settled.guaranteeCents = toMoneyInput(saved.guaranteeCents, { wholeDollars: true });
    if (typeof saved.hostCutBps === 'number') settled.hostCutBps = percentText(saved.hostCutBps);
    if (saved.payoutStructure) settled.payoutStructure = saved.payoutStructure.map(percentText);
    return settled;
};

const percentText = (basisPoints: number): string => String(basisPoints / 100);

export const defaultPrizeMoney = (): HostedPrizeMoney => {
    const { prize, guarantee, hostCut, split } = blankPrizeMoney();
    return { prizeFunding: prize, guaranteeCents: guarantee, hostCutBps: hostCut, payoutStructure: split };
};

/** A free event has no entry fees to pay a prize from. */
export const canPayFromEntryFees = ({ pricing }: Pick<EventForm, 'pricing'>): boolean => pricing !== 'free';

/** A hosted event's entry fee and prize money, as typed. */
export const hostedMoney = (form: EventForm): EventMoneyForm => {
    const { prizeFunding, guaranteeCents, hostCutBps, payoutStructure } = { ...defaultPrizeMoney(), ...form.hosted };
    return {
        fee: form.entryFee,
        prize: prizeFunding === 'entry_funded' && !canPayFromEntryFees(form) ? 'none' : prizeFunding,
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

/** When each of them is asked for. */
export const ASKED_MONEY = {
    prizeBasis: ({ hosting }) => hosting !== 'hosted',
    prizeCents: ({ hosting, prizeKind }) => hosting !== 'hosted' && prizeKind !== '' && prizeKind !== 'none',
    prizeFunding: ({ hosting }) => hosting === 'hosted',
    prize: (form) => form.hosting === 'hosted' && hostedMoney(form).prize === 'none',
    guaranteeCents: (form) => form.hosting === 'hosted' && hostedMoney(form).prize === 'guaranteed',
    hostCutBps: (form) => form.hosting === 'hosted' && hostedMoney(form).prize === 'entry_funded',
    payoutStructure: (form) => form.hosting === 'hosted' && hostedMoney(form).prize !== 'none',
} satisfies Partial<Record<SavedField, (form: EventForm) => boolean>>;

/** The entry fee and the prize of either kind of event, whichever kind it is. */
export const readMoney = (form: EventForm): EventFormReading => {
    const prizeMoney = readPrizeMoney(form);
    const values: DraftFields = {
        ...prizeMoney.values,
        prize: hostedMoney(form).prize === 'none' ? form.prizeDescription.trim() || null : null,
    };
    const unsaved: UnsavedFields = { ...prizeMoney.unsaved };

    if (form.prizeKind === 'none') {
        values.prizeCents = 0;
        values.prizeBasis = null;
    } else if (form.prizeKind) {
        values.prizeBasis = form.prizeKind;
        const { cents, problem } = readAmount(form.prize, 'None');
        if (problem) unsaved.prizeCents = { reason: problem, isRefused: true };
        else values.prizeCents = cents;
    }

    if (form.pricing === 'free') {
        values.entryFeeCents = 0;
    } else if (form.pricing === 'paid') {
        // A blank fee is cleared, or one saved as free earlier would stay free.
        const { cents, problem } = readAmount(form.entryFee, 'Free');
        const hostedProblem = form.hosting === 'hosted' && hostedMoneyProblems(form).fee;
        if (problem) unsaved.entryFeeCents = { reason: hostedProblem || problem, isRefused: true };
        else values.entryFeeCents = cents;
    }
    return { values, unsaved };
};

/** The prize money, and what's settled for the ways to pay it that aren't picked: the API ignores those. */
const readPrizeMoney = (form: EventForm): EventFormReading => {
    const money = hostedMoney(form);
    const { prize, guarantee, hostCut, split } = money;
    const values: DraftFields = { prizeFunding: prize === 'none' ? null : prize };
    const unsaved: UnsavedFields = {};
    const read = <Field extends PrizeMoneyField>(
        field: Field,
        problem: UnsavedField | null,
        value: DraftFields[Field],
    ) => {
        if (!ASKED_MONEY[field](form) && !(field in form.hosted)) return;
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
const shareProblem = (split: string[]): UnsavedField | null =>
    split.every((share) => share.trim() && isWholePercent(share))
        ? null
        : { reason: SHARE_PROBLEM, isRefused: !split.every(isWholePercent) };

/** `insteadOfZero` is the choice that says the amount is $0. */
const readAmount = (text: string, insteadOfZero: string): { cents: number | null; problem: string } => {
    if (!text.trim()) return { cents: null, problem: '' };
    const cents = parseMoneyInput(text);
    if (cents === null) return { cents, problem: 'Enter an amount in dollars, like 25 or 25.50.' };
    if (cents === 0) return { cents, problem: `Enter an amount above $0, or pick ${insteadOfZero}.` };
    return { cents, problem: cents > MAX_CENTS ? `Enter an amount of up to ${formatMoney(MAX_CENTS)}.` : '' };
};
