import { Link } from 'react-router';
import { teamSizeOf } from 'services/brackets';
import { eventFormUrl } from 'utils/eventFormUrl';
import { entryCostCents, eventPoolPreview } from 'utils/eventPool';
import { formatMoney, parseMoneyInput } from 'utils/moneyFormat';
import { ordinal } from 'utils/placement';
import hostStyles from '../Host.module.css';
import {
    GuaranteePreview,
    HostCutHint,
    PLATFORM_FEE_PERCENT,
    PayoutStructureEditor,
    prizeChoices,
} from '../PrizeMoney';
import { useEventForm } from './EventFormContext';
import { MAX_PRIZE_DESCRIPTION_LENGTH, guaranteeToPay, hostedMoney, hostedSettings } from './eventForm';
import type { EventForm, PrizeKind } from './eventForm';
import { ChoiceField, FieldGroup, TextField } from './fields';
import type { Choice } from './fields';
import { useHostedSettings, useUnit } from './FormatStep';
import { SummaryRow } from './SummaryRow';
import { WalletCover } from './WalletCover';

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
    const { form } = useEventForm();
    const { prize, hostCut, split } = hostedMoney(form);
    if (prize === 'none') return <SummaryRow label="Prize">{form.prizeDescription.trim() || 'None'}</SummaryRow>;
    const guarantee = guaranteeToPay(form);
    return (
        <>
            <SummaryRow label="Prize">
                {prize === 'entry_funded' ? 'From entry fees' : guarantee && `${dollars(guarantee)}, guaranteed by you`}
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
    const { form, edit } = useEventForm();
    const { editSettings } = useHostedSettings();
    const { prize } = hostedMoney(form);
    return (
        <>
            <ChoiceField
                field="entryFeeCents"
                label="Is it free or paid?"
                value={form.pricing}
                onChange={(pricing) => edit({ pricing })}
                choices={PRICINGS}
                input={form.pricing === 'paid' ? <EntryFeeInput /> : undefined}
            />
            <ChoiceField
                field="prizeFunding"
                label="Prize money"
                hint={form.pricing === 'paid' ? 'An event with an entry fee needs prize money.' : undefined}
                value={prize}
                onChange={(prizeFunding) => editSettings({ prizeFunding })}
                choices={prizeChoices({ hasEntryFees: form.pricing !== 'free' })}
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
    const { form, draftId } = useEventForm();
    const { editSettings } = useHostedSettings();
    const unit = useUnit();
    const money = hostedMoney(form);
    const { maxEntrants } = hostedSettings(form);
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
                        hint={`In whole US dollars. Taken from your uSync wallet when sign-ups open (as soon as you publish this event) and held for the event; it comes back if you cancel.${isPaid ? ` You keep the entry fees after uSync's ${PLATFORM_FEE_PERCENT}%.` : ''}`}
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
            {isPaid && !form.teamSize && (
                <p className={hostStyles.muted}>
                    <Link
                        to={eventFormUrl({ draftId, step: 'basics', field: 'teamSize' })}
                        className={hostStyles.externalLink}
                    >
                        Pick a team size in Basics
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

const EntryFeeInput = () => {
    const { form, edit } = useEventForm();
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
    "In US dollars. Paid from players' uSync wallets when their team signs up. Refunded if they unregister before the bracket is posted, or if you cancel.";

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
