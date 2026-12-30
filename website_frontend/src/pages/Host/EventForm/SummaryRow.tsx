import type { ReactNode } from 'react';
import hostStyles from '../Host.module.css';

/** One thing the host entered, in Review. */
export const SummaryRow = ({ label, children }: { label: string; children: ReactNode }) => (
    <>
        <dt>{label}</dt>
        <dd>{children || <span className={hostStyles.muted}>Not added yet</span>}</dd>
    </>
);
