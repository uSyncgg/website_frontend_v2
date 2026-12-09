import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { LoadingWheel } from 'components/LoadingWheel/LoadingWheel';
import { useStaffPassEvent } from 'hooks/useStaffPasses';
import type { StaffPassEventHeader, PassOrderStatus } from 'services/staffPasses';
import { StaffPassTierCounts } from './StaffPassTierCounts';
import { getLoadErrorMessage, isNotFound } from 'utils/apiError';
import { StaffPassOrders } from './StaffPassOrders';
import styles from './AdminAnalytics.module.css';

// /admin/passes/:eventId - one listed LAN's pass page for uSync Staff. Read-only.
// RequireAdmin decides who reaches this page.

const PASSES_TAB_URL = '/admin/analytics?tab=passes';

const PassEventHeader = ({ event }: { event: StaffPassEventHeader }) => (
    <header className={styles.header}>
        <div>
            <p className={styles.eyebrow}>uSync Staff · Passes</p>
            <h1 className={styles.title}>{event.name}</h1>
            <p className={styles.subtitle}>{event.date}</p>
            <p className={styles.subtitle}>
                <Link to={`/passes${event.path}`}>Public pass page</Link>
            </p>
        </div>
    </header>
);

const PassEventDetails = ({ eventId }: { eventId: string }) => {
    // Held here, not in the orders list, because the list unmounts while the page re-requests.
    const [status, setStatus] = useState<PassOrderStatus>('paid');
    const { data, loading, error } = useStaffPassEvent(eventId, status);

    if (loading) return <LoadingWheel />;
    if (isNotFound(error)) {
        return <p className={styles.error}>This event doesn't exist or isn't selling passes through uSync.</p>;
    }
    if (error || !data) {
        return <p className={styles.error}>{getLoadErrorMessage(error, 'Unable to load this pass page right now.')}</p>;
    }

    return (
        <>
            <PassEventHeader event={data.event} />
            <StaffPassTierCounts passTiers={data.pass_tiers} sharedPassCapacities={data.shared_pass_capacities} />
            <StaffPassOrders passOrders={data.pass_orders} status={status} onStatusChange={setStatus} />
        </>
    );
};

export const StaffPassEvent = () => {
    const { eventId } = useParams();

    return (
        <div className={`standardContainer ${styles.page}`}>
            <title>uSync | Staff Pass View</title>
            <meta name="robots" content="noindex, nofollow" />

            <div className={styles.inner}>
                <p>
                    <Link to={PASSES_TAB_URL}>Back to Passes</Link>
                </p>
                {eventId ? <PassEventDetails eventId={eventId} /> : <p className={styles.error}>No event was given.</p>}
            </div>
        </div>
    );
};
