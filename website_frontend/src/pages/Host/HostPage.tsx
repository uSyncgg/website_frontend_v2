import type { ReactNode } from 'react';
import hostStyles from './Host.module.css';

type HostPageProps = { title: string; heading: string; children: ReactNode };

/** A page where a host fills something in. Search engines leave these out. */
export const HostPage = ({ title, heading, children }: HostPageProps) => (
    <div className={`standardContainer ${hostStyles.page}`}>
        <title>{`uSync | ${title}`}</title>
        <meta name="robots" content="noindex, nofollow" />
        <div className={hostStyles.narrow}>
            <div className={hostStyles.pageHeader}>
                <h1 className={hostStyles.title}>{heading}</h1>
            </div>
            {children}
        </div>
    </div>
);

/** What a page says when it has nothing to fill in, and what to do instead. */
export const EmptyState = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className={hostStyles.emptyState} role="alert">
        <h2 className={hostStyles.sectionTitle}>{title}</h2>
        {children}
    </div>
);
