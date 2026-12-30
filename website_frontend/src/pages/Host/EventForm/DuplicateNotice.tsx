import type { HostedEvent } from 'services/brackets';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { localTimezoneOf, whyFeeNotCopied } from './duplicatedEvent';

type DuplicateNoticeProps = { event: HostedEvent; address: string | null };

/** Which event a new one is a copy of, and what the host has to fill in again. */
export const DuplicateNotice = ({ event, address }: DuplicateNoticeProps) => {
    const missing = notCopied(event, address);
    return (
        <section className={`${hostStyles.card} ${styles.duplicateNotice}`} aria-label="Duplicated event">
            <p>
                This starts as a copy of <strong>{event.name}</strong>, without its date and images. Check everything
                before you publish. {event.name} itself won't change.
            </p>
            {missing.length > 0 && (
                <ul className={styles.refusals}>
                    {missing.map((reason) => (
                        <li key={reason}>{reason}</li>
                    ))}
                </ul>
            )}
        </section>
    );
};

const PICK_A_FEE = 'Pick Free or Paid in Entry fee & prize.';

const notCopied = (event: HostedEvent, address: string | null): string[] => {
    const reasons: string[] = [];
    if (event.eventType === 'league') reasons.push("Leagues can't be posted for now, so pick another type.");
    if (event.eventType === 'lan' && !address) {
        reasons.push(`The address wasn't copied, because uSync only has "${event.venue}" for it. Enter it again.`);
    }
    if (!localTimezoneOf(event)) {
        reasons.push("The start time wasn't copied, because we don't know the venue's timezone. Enter it again.");
    }
    const feeReason = whyFeeNotCopied(event);
    if (feeReason === 'sold passes') {
        reasons.push(
            `The entry fee wasn't copied, because the event sold passes, which a new one can't. ${PICK_A_FEE}`,
        );
    }
    if (feeReason === 'only text') {
        reasons.push(`The entry fee wasn't copied, because it was only written as "${event.entryFee}". ${PICK_A_FEE}`);
    }
    return reasons;
};
