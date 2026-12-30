import { useState } from 'react';
import { Link } from 'react-router';
import { LoadingWheel } from 'components/LoadingWheel/LoadingWheel';
import { useRouteParams } from 'hooks/useRouteParams';
import { useStaffPassEvent } from 'hooks/useStaffPasses';
import { ROUTE_PATHS } from 'routes/routePaths';
import type { StaffPassEventHeader, PassOrderStatus } from 'services/staffPasses';
import { StaffPassTierCounts } from './StaffPassTierCounts';
import { getLoadErrorMessage, isNotFound } from 'utils/apiError';
import { StaffPassOrders } from './StaffPassOrders';
import { StaffPassBracketSection } from './StaffPassBracket';
import { StaffPassEntrants } from './StaffPassEntrants';
import { PASSES_TAB_URL } from './staffPassUrls';
import styles from './AdminAnalytics.module.css';

// /admin/passes/:eventId - one listed LAN's pass page for uSync Staff. Read-only, apart from
// creating the main event's bracket. Its entrants show once the bracket exists.
// RequireAdmin decides who reaches this page.

const PassEventHeader = ({ event }: { event: StaffPassEventHeader }) => (
    <header className={styles.header}>
        <div>
            <p className={styles.eyebrow}>uSync Staff · Passes</p>
            <h1 className={styles.title}>{event.name}</h1>
            <p className={styles.subtitle}>{event.date}</p>
        </div>
    </header>
);

const PassEventDetails = ({ eventId }: { eventId: string }) => {
    // Held here, not in the orders list, because the status is part of the pass page request.
    const [status, setStatus] = useState<PassOrderStatus>('paid');
    const { data, loading, error, reload } = useStaffPassEvent(eventId, status);

    // Only the first load replaces the page. A status change keeps the last page up and only the pass
    // orders wait, so the header and counts don't flash away.
    if (!data) {
        if (loading) return <LoadingWheel />;
        if (isNotFound(error)) {
            return <p className={styles.error}>This event doesn't exist or isn't selling passes through uSync.</p>;
        }
        return <p className={styles.error}>{getLoadErrorMessage(error, 'Unable to load this pass page right now.')}</p>;
    }

    return (
        <>
            <PassEventHeader event={data.event} />
            <StaffPassBracketSection
                eventId={eventId}
                lanDate={data.event.date}
                bracket={data.bracket}
                onChanged={reload}
            />
            {/* Keyed by status so unpublishing reloads the entrants, unlocked again. */}
            {data.bracket && <StaffPassEntrants key={data.bracket.status} eventId={eventId} />}
            <StaffPassTierCounts passTiers={data.pass_tiers} sharedPassCapacities={data.shared_pass_capacities} />
            <StaffPassOrders
                passOrders={data.pass_orders}
                passTiers={data.pass_tiers}
                status={status}
                onStatusChange={setStatus}
                loading={loading}
                loadError={error}
            />
        </>
    );
};

export const StaffPassEvent = () => {
    const { eventId } = useRouteParams(ROUTE_PATHS.staffPassPage);

    return (
        <div className={`standardContainer ${styles.page}`}>
            <title>uSync | Staff Pass View</title>
            <meta name="robots" content="noindex, nofollow" />

            <div className={styles.inner}>
                <p>
                    <Link to={PASSES_TAB_URL}>Back to Passes</Link>
                </p>
                <PassEventDetails eventId={eventId} />
            </div>
        </div>
    );
};
