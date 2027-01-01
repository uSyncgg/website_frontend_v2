import { useId } from 'react';
import hostStyles from '../Host.module.css';
import styles from '../EventForm/EventForm.module.css';
import { useOpenConversion } from './ConversionContext';

/** What players see about the fee and prize now, after `intro`. Nothing for a listing without fee bullets. */
export const ListedFeeBullets = ({ intro }: { intro: string }) => {
    const { feeBullets } = useOpenConversion();
    const introId = useId();
    if (feeBullets.length === 0) return null;
    return (
        <div>
            <p id={introId} className={hostStyles.muted}>
                {intro}
            </p>
            <ul aria-labelledby={introId} className={styles.refusals}>
                {feeBullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                ))}
            </ul>
        </div>
    );
};
