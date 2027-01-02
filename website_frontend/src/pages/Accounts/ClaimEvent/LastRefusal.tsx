import { useId } from 'react';
import type { ApiSchema } from 'types/api';
import styles from './ClaimEvent.module.css';

type Refusal = ApiSchema<'ClaimRefusalOut'>;

const TITLES: Record<Refusal['status'], string> = {
    rejected: "Your last claim wasn't approved",
    revoked: 'The approval of your last claim was undone',
};

/** Why the host's last claim was turned down, above whatever they can do now. */
export const LastRefusal = ({ refusal }: { refusal: Refusal }) => {
    const titleId = useId();
    return (
        <section className={styles.refusal} aria-labelledby={titleId}>
            <h2 id={titleId} className={styles.cardTitle}>
                {TITLES[refusal.status]}
            </h2>
            <p className={`${styles.text} ${styles.refusalReason}`}>
                {refusal.reason ?? 'No reason was recorded. Contact us if you want to know why.'}
            </p>
        </section>
    );
};
