import { Link } from 'react-router';
import { LoadingWheel } from 'components/LoadingWheel/LoadingWheel';
import { useStaffPassEvents } from 'hooks/useStaffPasses';
import type { StaffPassEventSummary } from 'services/staffPasses';
import { getLoadErrorMessage } from 'utils/apiError';
import { formatPassCount } from './StaffPassTierCounts';
import styles from './AdminAnalytics.module.css';

// Passes tab of /admin/analytics: every published, non-archived listed LAN with at least one
// Pass Tier. Each row opens that event's pass page.

export const staffPassEventUrl = (eventId: string) => `/admin/passes/${encodeURIComponent(eventId)}`;

const PassEventRow = ({ event }: { event: StaffPassEventSummary }) => (
    <tr>
        <td>
            <Link className={styles.eventName} to={staffPassEventUrl(event.id)}>
                {event.name}
            </Link>
            {event.sold_out && <span className={styles.frozenBadge}>Sold out</span>}
        </td>
        <td>{event.date}</td>
        <td>{event.tier_count.toLocaleString('en-US')}</td>
        <td className={styles.money}>{formatPassCount(event.total_paid)}</td>
        <td className={styles.money}>{formatPassCount(event.total_capacity)}</td>
    </tr>
);

export const StaffPassesTab = () => {
    const { data, loading, error } = useStaffPassEvents();

    if (loading) return <LoadingWheel />;
    if (error || !data) {
        return <p className={styles.error}>{getLoadErrorMessage(error, 'Unable to load pass sales right now.')}</p>;
    }

    const { events } = data;

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h2 className={styles.cardTitle}>Listed LANs selling passes</h2>
                    <p className={styles.cardSubtitle}>
                        {events.length.toLocaleString('en-US')} {events.length === 1 ? 'event' : 'events'}
                    </p>
                </div>
            </div>

            {events.length === 0 ? (
                <p className={styles.cardSubtitle}>No listed LANs are selling passes right now.</p>
            ) : (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Event</th>
                                <th>Date</th>
                                <th>Pass Tiers</th>
                                <th className={styles.money}>Paid</th>
                                <th className={styles.money}>Capacity</th>
                            </tr>
                        </thead>
                        <tbody>
                            {events.map((event) => (
                                <PassEventRow key={event.id} event={event} />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
};
