import { useStaffPassEntrants } from 'hooks/useStaffPasses';
import type { EntrantSource, StaffPassEntrant } from 'services/staffPasses';
import { getLoadErrorMessage } from 'utils/apiError';
import styles from './AdminAnalytics.module.css';
import orderStyles from './StaffPassOrders.module.css';

// The entrants of a listed LAN's bracket, on its staff pass page: every team with a paid
// competitor pass order plus teams staff added by hand. Read-only for now.

const SOURCE_LABELS: Record<EntrantSource, string> = {
    pass_order: 'Pass order',
    hand_added: 'Added by hand',
};

const EntrantRow = ({ entrant }: { entrant: StaffPassEntrant }) => (
    <tr>
        <th scope="row" className={orderStyles.rowHeader}>
            {entrant.name}
            {entrant.purchased_name !== null && entrant.purchased_name !== entrant.name && (
                <div className={styles.footnote}>Bought as: {entrant.purchased_name}</div>
            )}
        </th>
        <td>{SOURCE_LABELS[entrant.source]}</td>
        <td>{entrant.gamertags.length > 0 ? entrant.gamertags.join(', ') : 'No gamertags'}</td>
        <td>{entrant.excluded && <span className={styles.status}>Excluded</span>}</td>
    </tr>
);

const EntrantList = ({ eventId }: { eventId: string }) => {
    const { data, loading, error } = useStaffPassEntrants(eventId);

    if (!data) {
        if (loading) return <p>Loading entrants...</p>;
        return <p className={styles.error}>{getLoadErrorMessage(error, 'Unable to load the entrants right now.')}</p>;
    }
    if (data.entrants.length === 0) {
        return <p>No entrants yet. Teams appear here once their competitor pass order is paid.</p>;
    }
    return (
        <div className={styles.tableWrap}>
            <table className={styles.table} aria-label="Entrants">
                <thead>
                    <tr>
                        <th scope="col">Team</th>
                        <th scope="col">Source</th>
                        <th scope="col">Gamertags</th>
                        <th scope="col">Status</th>
                    </tr>
                </thead>
                <tbody>
                    {data.entrants.map((entrant) => (
                        <EntrantRow key={entrant.id} entrant={entrant} />
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export const StaffPassEntrants = ({ eventId }: { eventId: string }) => (
    <section className={styles.card} aria-label="Entrants">
        <div className={styles.cardHeader}>
            <div>
                <h2 className={styles.cardTitle}>Entrants</h2>
                <p className={styles.cardSubtitle}>
                    Paid competitor pass orders join automatically until the bracket is published.
                </p>
            </div>
        </div>
        <EntrantList eventId={eventId} />
    </section>
);
