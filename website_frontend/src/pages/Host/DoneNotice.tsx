import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import styles from './Host.module.css';

/** Says what was just done. Takes the focus, as the button that had it is gone. */
export const DoneNotice = ({ children }: { children: ReactNode }) => {
    const notice = useRef<HTMLDivElement>(null);
    useEffect(() => notice.current?.focus(), []);
    return (
        <div ref={notice} role="status" tabIndex={-1} className={styles.doneNotice}>
            {children}
        </div>
    );
};
