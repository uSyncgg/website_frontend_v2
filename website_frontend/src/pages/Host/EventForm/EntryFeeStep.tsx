import { Link } from 'react-router';
import { teamSizeOf } from 'services/brackets';
import { entryFeeText } from 'utils/entryFeeText';
import { eventPoolPreview } from 'utils/eventPool';
import { formatMoney, parseMoneyInput } from 'utils/moneyFormat';
import { ordinal } from 'utils/placement';
import { PRIZE_BASIS_LABELS } from 'utils/prizeBasis';
import { unitLabel } from '../hostShared';
import hostStyles from '../Host.module.css';
import {
    GuaranteePreview,
    HostCutHint,
    PLATFORM_FEE_PERCENT,
    PayoutStructureEditor,
    prizeChoices,
} from '../PrizeMoney';
import { useEventFields } from './EventFieldsContext';
import { useEventSteps } from './EventStepsContext';
import { hostedSettings, isAsked } from './eventForm';
import type { EventForm, PrizeKind } from './eventForm';
import { canPayFromEntryFees, MAX_PRIZE_DESCRIPTION_LENGTH, guaranteeToPay, hostedMoney } from './eventFormMoney';
import { ChoiceField, FieldGroup, TextField } from './fields';
import type { Choice } from './fields';
import { useHostedSettings } from './FormatStep';
import { SummaryRow } from './SummaryRow';
import { WalletCover } from './WalletCover';

export const EntryFeeStep = () => {
    const { form } = useEventFields();
    return form.hosting === 'hosted' ? <HostedEntryFee /> : <ListedEntryFee />;
};

export const ListedEntryFee = () => {
    const { form, edit } = useEventFields();
    return (
        <>
            {form.hosting === 'listed' && (
                <p className={hostStyles.muted}>
                    You collect entry fees and pay the prize yourself. uSync doesn't handle this money.
                </p>
            )}
            <PricingField />
            <ChoiceField
                field="prizeBasis"
                label="Is there a prize?"
                value={form.prizeKind}
                onChange={(prizeKind) => edit({ prizeKind })}
                choices={PRIZE_KINDS}
            />
            {isAsked(form, 'prizeCents') && (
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
    const { form } = useEventFields();
    return (
        <>
            <SummaryRow label={isPerPerson(form) ? 'Price' : 'Entry fee'}>
                {form.pricing === 'free' ? 'Free' : feeText(form)}
            </SummaryRow>
            {form.hosting === 'hosted' ? <HostedPrizeRows /> : <SummaryRow label="Prize">{prizeText(form)}</SummaryRow>}
        </>
    );
};

const HostedPrizeRows = () => {
    const { form } = useEventFields();
    const { prize, hostCut, split } = hostedMoney(form);
    if (prize === 'none') return <SummaryRow label="Prize">{form.prizeDescription.trim() || 'None'}</SummaryRow>;
    const guarantee = guaranteeToPay(form);
    return (
        <>
            <SummaryRow label="Prize">
                {prize === 'entry_funded'
                    ? 'From entry fees'
                    : guarantee && `${formatMoney(guarantee)}, guaranteed by you`}
            </SummaryRow>
            {prize === 'entry_funded' && (
                <SummaryRow label="Your cut">{`${hostCut.trim() || 0}% of the entry fees after uSync's`}</SummaryRow>
            )}
            <SummaryRow label="Payouts">
                {split.map((share, index) => `${ordinal(index + 1)} ${share.trim() || '?'}%`).join(', ')}
            </SummaryRow>
        </>
    );
};

const HostedEntryFee = () => {
    const { form, edit } = useEventFields();
    const { editSettings } = useHostedSettings();
    const { prize } = hostedMoney(form);
    return (
        <>
            <PricingField />
            <ChoiceField
                field="prizeFunding"
                label="Prize money"
                hint={form.pricing === 'paid' ? 'An event with an entry fee needs prize money.' : undefined}
                value={prize}
                onChange={(prizeFunding) => editSettings({ prizeFunding })}
                choices={prizeChoices({ hasEntryFees: canPayFromEntryFees(form) })}
            />
            {prize === 'none' ? (
                <TextField
                    field="prize"
                    label="Prize description (optional)"
                    value={form.prizeDescription}
                    onChange={(prizeDescription) => edit({ prizeDescription })}
                    placeholder="e.g. Bragging rights, a trophy"
                    maxLength={MAX_PRIZE_DESCRIPTION_LENGTH}
                />
            ) : (
                <PrizeMoney />
            )}
        </>
    );
};

const PrizeMoney = () => {
    const { form } = useEventFields();
    const { steps, stepUrl, finishWords } = useEventSteps();
    const { editSettings } = useHostedSettings();
    const unit = unitLabel(form);
    const money = hostedMoney(form);
    const { maxEntrants } = hostedSettings(form);
    const teamSizeStep = steps.find(({ fields }) => fields.includes('teamSize'));
    const isPaid = form.pricing === 'paid';
    const preview = eventPoolPreview(money, {
        // What a team pays isn't known without its size, so nothing that comes from fees is shown.
        chargesEntryFee: isPaid && form.teamSize !== '',
        teamSize: teamSizeOf(form),
        maxEntrants: maxEntrants.isOn ? maxEntrants.text : null,
    });
    return (
        <>
            {money.prize === 'guaranteed' && (
                <div className={hostStyles.field}>
                    <TextField
                        field="guaranteeCents"
                        label="Guaranteed prize pool"
                        hint={`In whole US dollars. Taken from your uSync wallet when registration opens (as soon as you ${finishWords.verb} this event) and held for the event; it comes back if you cancel.${isPaid ? ` You keep the entry fees after uSync's ${PLATFORM_FEE_PERCENT}%.` : ''}`}
                        inputMode="numeric"
                        value={money.guarantee}
                        onChange={(guaranteeCents) => editSettings({ guaranteeCents })}
                        placeholder="e.g. 100"
                    />
                    <WalletCover />
                    <GuaranteePreview preview={preview} unit={unit} />
                </div>
            )}
            {money.prize === 'entry_funded' && (
                <TextField
                    field="hostCutBps"
                    label="Your cut of the entry fees (%)"
                    hint={<HostCutHint preview={preview} unit={unit} />}
                    inputMode="numeric"
                    value={money.hostCut}
                    onChange={(hostCutBps) => editSettings({ hostCutBps })}
                />
            )}
            {isPaid && !form.teamSize && teamSizeStep && (
                <p className={hostStyles.muted}>
                    <Link to={stepUrl(teamSizeStep.name, 'teamSize')} className={hostStyles.externalLink}>
                        Pick a team size in {teamSizeStep.title}
                    </Link>{' '}
                    to see what the entry fees add up to.
                </p>
            )}
            <FieldGroup field="payoutStructure" label="Payout structure">
                <div className={hostStyles.field}>
                    <PayoutStructureEditor
                        split={money.split}
                        onChange={(payoutStructure) => editSettings({ payoutStructure })}
                        isEntryFunded={money.prize === 'entry_funded'}
                        preview={preview}
                        unit={unit}
                    />
                </div>
            </FieldGroup>
        </>
    );
};

const PricingField = () => {
    const { form, edit } = useEventFields();
    return (
        <ChoiceField
            field="entryFeeCents"
            label="Is it free or paid?"
            value={form.pricing}
            onChange={(pricing) => edit({ pricing })}
            choices={PRICINGS}
            input={form.pricing === 'paid' ? <EntryFeeInput /> : undefined}
        />
    );
};

const EntryFeeInput = () => {
    const { form, edit } = useEventFields();
    return (
        <>
            <TextField
                field="entryFeeCents"
                label={isPerPerson(form) ? 'Price per person' : 'Entry fee per player'}
                hint={form.hosting === 'hosted' ? HOSTED_FEE_HINT : 'In US dollars.'}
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

const HOSTED_FEE_HINT =
    "In US dollars. Paid from players' uSync wallets when their team registers. Refunded if they pull out before the bracket is posted, or if you cancel.";

const PRICINGS: Choice<'free' | 'paid'>[] = [
    { value: 'free', label: 'Free' },
    { value: 'paid', label: 'Paid' },
];

const PRIZE_KINDS: Choice<PrizeKind>[] = [
    { value: 'none', label: 'None' },
    {
        value: 'guaranteed',
        label: PRIZE_BASIS_LABELS.guaranteed,
        description: "It won't change with the number of entrants.",
    },
    {
        value: 'entrant_based',
        label: PRIZE_BASIS_LABELS.entrant_based,
        description: 'It depends on how many entrants you get.',
    },
];

const dollars = (cents: number): string => formatMoney(cents, { wholeDollars: true });

const isPerPerson = ({ eventType }: EventForm): boolean => eventType === 'convention';

/** '' until there's an amount. */
const feeText = (form: EventForm): string => {
    const entryFeeCents = parseMoneyInput(form.entryFee);
    if (form.pricing !== 'paid' || !entryFeeCents) return '';
    return entryFeeText({ entryFeeCents, teamSize: teamSizeOf(form), payer: isPerPerson(form) ? 'person' : 'player' });
};

const prizeText = (form: EventForm): string => {
    // Not picking one publishes the event without a prize.
    if (!isAsked(form, 'prizeCents')) return 'None';
    const cents = parseMoneyInput(form.prize);
    const kind = PRIZE_KINDS.find(({ value }) => value === form.prizeKind);
    return cents && kind ? `${dollars(cents)}, ${kind.label.toLowerCase()}` : '';
};
