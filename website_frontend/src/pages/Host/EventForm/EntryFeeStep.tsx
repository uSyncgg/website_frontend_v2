import { teamSizeOf } from 'services/brackets';
import { entryCostCents } from 'utils/eventPool';
import { formatMoney, parseMoneyInput } from 'utils/moneyFormat';
import hostStyles from '../Host.module.css';
import { useEventForm } from './EventFormContext';
import { MAX_PRIZE_DESCRIPTION_LENGTH } from './eventForm';
import type { EventForm, PrizeKind } from './eventForm';
import { ChoiceField, TextField } from './fields';
import type { Choice } from './fields';
import { SummaryRow } from './SummaryRow';

export const EntryFeeStep = () => {
    const { form, edit } = useEventForm();
    if (form.hosting === 'hosted') return <HostedEntryFee />;
    return (
        <>
            {form.hosting === 'listed' && (
                <p className={hostStyles.muted}>
                    You collect entry fees and pay the prize yourself. uSync doesn't handle this money.
                </p>
            )}
            <ChoiceField
                field="entryFeeCents"
                label="Is it free or paid?"
                value={form.pricing}
                onChange={(pricing) => edit({ pricing })}
                choices={PRICINGS}
                input={form.pricing === 'paid' ? <EntryFeeInput /> : undefined}
            />
            <ChoiceField
                field="prizeBasis"
                label="Is there a prize?"
                value={form.prizeKind}
                onChange={(prizeKind) => edit({ prizeKind })}
                choices={PRIZE_KINDS}
            />
            {hasPrize(form) && (
                <TextField
                    field="prizeCents"
                    label="Prize pool"
                    hint="In US dollars. Put non-cash prizes in the description."
                    inputMode="decimal"
                    value={form.prize}
                    onChange={(prize) => edit({ prize })}
                    placeholder="e.g. 500"
                />
            )}
        </>
    );
};

export const EntryFeeSummary = () => {
    const { form } = useEventForm();
    const isHosted = form.hosting === 'hosted';
    return (
        <>
            <SummaryRow label={isPerPerson(form) ? 'Price' : 'Entry fee'}>
                {form.pricing === 'free' ? 'Free' : feeText(form)}
            </SummaryRow>
            <SummaryRow label="Prize">{isHosted ? form.prizeDescription.trim() || 'None' : prizeText(form)}</SummaryRow>
        </>
    );
};

const HostedEntryFee = () => {
    const { form, edit } = useEventForm();
    return (
        <>
            <ChoiceField
                field="entryFeeCents"
                label="Is it free or paid?"
                value={form.pricing}
                onChange={(pricing) => edit({ pricing })}
                choices={PRICINGS.filter(({ value }) => value === 'free')}
            />
            <TextField
                field="prize"
                label="Prize description (optional)"
                value={form.prizeDescription}
                onChange={(prizeDescription) => edit({ prizeDescription })}
                placeholder="e.g. Bragging rights, a trophy"
                maxLength={MAX_PRIZE_DESCRIPTION_LENGTH}
            />
        </>
    );
};

const EntryFeeInput = () => {
    const { form, edit } = useEventForm();
    return (
        <>
            <TextField
                field="entryFeeCents"
                label={isPerPerson(form) ? 'Price per person' : 'Entry fee per player'}
                hint="In US dollars."
                inputMode="decimal"
                value={form.entryFee}
                onChange={(entryFee) => edit({ entryFee })}
                placeholder="e.g. 25"
            />
            <p className={hostStyles.preWrap} aria-live="polite">
                {feeText(form)}
            </p>
        </>
    );
};

const PRICINGS: Choice<'free' | 'paid'>[] = [
    { value: 'free', label: 'Free' },
    { value: 'paid', label: 'Paid' },
];

const PRIZE_KINDS: Choice<PrizeKind>[] = [
    { value: 'none', label: 'None' },
    { value: 'guaranteed', label: 'Guaranteed', description: "It won't change with the number of entrants." },
    { value: 'entrant_based', label: 'Based on entrants', description: 'It depends on how many entrants you get.' },
];

const hasPrize = ({ prizeKind }: EventForm): boolean => prizeKind !== '' && prizeKind !== 'none';

const dollars = (cents: number): string => formatMoney(cents, { wholeDollars: true });

/** A convention has no teams, and not everyone there plays. */
const isPerPerson = ({ eventType }: EventForm): boolean => eventType === 'convention';

/** "$81.25 per player · $325 per team", or '' until there's an amount. */
const feeText = (form: EventForm): string => {
    const entryFeeCents = parseMoneyInput(form.entryFee);
    if (form.pricing !== 'paid' || !entryFeeCents) return '';
    if (isPerPerson(form)) return `${dollars(entryFeeCents)} per person`;
    const teamSize = teamSizeOf(form);
    const perPlayer = `${dollars(entryFeeCents)} per player`;
    return teamSize > 1 ? `${perPlayer} · ${dollars(entryCostCents({ entryFeeCents, teamSize }))} per team` : perPlayer;
};

const prizeText = (form: EventForm): string => {
    // Not picking one publishes the event without a prize.
    if (!hasPrize(form)) return 'None';
    const cents = parseMoneyInput(form.prize);
    const kind = PRIZE_KINDS.find(({ value }) => value === form.prizeKind);
    return cents && kind ? `${dollars(cents)}, ${kind.label.toLowerCase()}` : '';
};
