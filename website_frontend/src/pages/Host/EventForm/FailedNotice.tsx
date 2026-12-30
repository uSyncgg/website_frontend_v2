import type { ReactNode } from 'react';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';

/** Says that something on the form didn't load or save, and lets the host ask for it again. */
export const FailedNotice = ({ children, onTryAgain }: { children: ReactNode; onTryAgain: () => void }) => (
    <div className={styles.failed} role="alert">
        <p>{children}</p>
        <button type="button" className={`${hostStyles.ghostBtn} ${hostStyles.smallBtn}`} onClick={onTryAgain}>
            Try again
        </button>
    </div>
);
