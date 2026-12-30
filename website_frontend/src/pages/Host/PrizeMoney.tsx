import { useId } from 'react';
import { MAX_PLACEMENTS, defaultSplit } from 'utils/eventPool';
import type { EventMoneyForm, EventPoolPreview } from 'utils/eventPool';
import { formatMoney } from 'utils/moneyFormat';
import { ordinal } from 'utils/placement';
import { DEFAULT_PLATFORM_FEE_BPS } from 'utils/platformFee';
import styles from './Host.module.css';

// A hosted event's prize money and what it comes to, while the event is being set up.

export const PLATFORM_FEE_PERCENT = DEFAULT_PLATFORM_FEE_BPS / 100;

const PRIZE_CHOICES: { value: EventMoneyForm['prize']; label: string }[] = [
    { value: 'none', label: 'None' },
    { value: 'guaranteed', label: 'Guaranteed by me' },
    { value: 'entry_funded', label: 'From entry fees' },
];

export const prizeChoices = ({ hasEntryFees }: { hasEntryFees: boolean }) =>
    PRIZE_CHOICES.filter(({ value }) => hasEntryFees || value !== 'entry_funded');

/** `unit` is what enters it: players or teams. */
type PreviewProps = { preview: EventPoolPreview | null; unit: string };

export const GuaranteePreview = ({ preview, unit }: PreviewProps) =>
    preview && preview.prizePool > 0 ? (
        <p className={styles.fieldHint}>
            Prize pool {formatMoney(preview.prizePool)}, fixed however many {unit} enter.
            {preview.entryFeeCents > 0 && (
                <>
                    {' '}
                    With {preview.entrants} {unit} entered: {formatMoney(preview.eventPool)} paid in, Platform Fee{' '}
                    {formatMoney(preview.platformFee)}, you {formatMoney(preview.hostCut)}.
                </>
            )}
        </p>
    ) : null;

export const HostCutHint = ({ preview, unit }: PreviewProps) => (
    <>
        uSync takes {PLATFORM_FEE_PERCENT}% of the entry fees, then you take this much of what's left (0-50%). The rest
        is the prize pool.
        {preview && preview.entryFeeCents > 0 && (
            <>
                {' '}
                With {preview.entrants} {unit} entered: {formatMoney(preview.eventPool)} paid in, Platform Fee{' '}
                {formatMoney(preview.platformFee)}, you {formatMoney(preview.hostCut)}, prize pool{' '}
                {formatMoney(preview.prizePool)}.
            </>
        )}
    </>
);

type PayoutStructureEditorProps = PreviewProps & {
    /** Whole percents as typed, best placement first. */
    split: string[];
    onChange: (split: string[]) => void;
    isEntryFunded: boolean;
};

export const PayoutStructureEditor = ({
    split,
    onChange,
    isEntryFunded,
    preview,
    unit,
}: PayoutStructureEditorProps) => {
    const placementsId = useId();
    const paid = preview && preview.prizePool > 0 ? preview : null;
    return (
        <>
            <label htmlFor={placementsId}>Placements paid</label>
            <select
                id={placementsId}
                className={styles.select}
                style={{ maxWidth: '10rem' }}
                value={split.length}
                onChange={(event) => onChange(defaultSplit(Number(event.target.value)))}
            >
                {Array.from({ length: MAX_PLACEMENTS }, (_, index) => index + 1).map((placements) => (
                    <option key={placements} value={placements}>
                        {placements === 1 ? 'Winner takes all' : `Top ${placements}`}
                    </option>
                ))}
            </select>
            <div style={{ marginTop: '.6rem' }}>
                {split.map((share, position) => (
                    <div key={position} className={styles.payoutRow}>
                        <span>{ordinal(position + 1)}</span>
                        <input
                            className={styles.input}
                            type="number"
                            min={1}
                            max={100}
                            step={1}
                            value={share}
                            onChange={(event) =>
                                onChange(split.map((other, index) => (index === position ? event.target.value : other)))
                            }
                            aria-label={`${ordinal(position + 1)} placement percent`}
                        />
                        <span className={styles.muted}>%</span>
                        {paid?.placements[position] && (
                            <span className={styles.muted}>{formatMoney(paid.placements[position].cents)}</span>
                        )}
                    </div>
                ))}
            </div>
            <p className={styles.fieldHint}>
                Each placement's share of the prize pool. A team's share is split equally between the players who played
                for it.
                {isEntryFunded && paid && ` Amounts are for the max prize pool, with ${paid.entrants} ${unit} entered.`}
            </p>
        </>
    );
};
