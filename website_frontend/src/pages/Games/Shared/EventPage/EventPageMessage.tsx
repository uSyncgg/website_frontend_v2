import type { ReactNode } from 'react';
import styles from './EventPage.module.css';

/** Said in place of a page's content. */
export const EventPageMessage = ({ children }: { children: ReactNode }) => <p className={styles.message}>{children}</p>;
