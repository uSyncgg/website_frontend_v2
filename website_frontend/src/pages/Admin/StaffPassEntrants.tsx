import { useMemo } from 'react';
import { LanEntrantList } from 'pages/Host/LanEntrantList';
import { staffPassEntrantRequests } from 'services/staffPasses';
import styles from './AdminAnalytics.module.css';

// The entrants of a listed LAN's bracket, on its staff pass page: every team with a paid competitor pass order plus
// teams added by hand.

export const StaffPassEntrants = ({ eventId }: { eventId: string }) => {
    const requests = useMemo(() => staffPassEntrantRequests(eventId), [eventId]);
    return (
        <section className={styles.card} aria-label="Entrants">
            <div className={styles.cardHeader}>
                <div>
                    <h2 className={styles.cardTitle}>Entrants</h2>
                    <p className={styles.cardSubtitle}>
                        Paid competitor pass orders join automatically until the bracket is published. Add teams that
                        paid another way by hand, and exclude a no-show instead of refunding it.
                    </p>
                </div>
            </div>
            <LanEntrantList requests={requests} />
        </section>
    );
};
