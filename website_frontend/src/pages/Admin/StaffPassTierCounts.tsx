import type { StaffPassTier, StaffSharedPassCapacity } from 'services/staffPasses';
import { formatMoney } from 'utils/moneyFormat';
import { formatPassCount } from 'utils/passCountFormat';
import styles from './AdminAnalytics.module.css';

// Paid / Held / Remaining / Capacity for each pass tier and shared pass capacity on a pass page.
// The backend counts from pass orders; this only displays them.

const CountColumnHeaders = () => (
    <>
        <th className={styles.money}>Paid</th>
        <th className={styles.money}>Held</th>
        <th className={styles.money}>Remaining</th>
        <th className={styles.money}>Capacity</th>
    </>
);

const PassTierRow = ({ tier, sharedName }: { tier: StaffPassTier; sharedName: string | null }) => (
    <tr>
        <td>
            <span className={styles.eventName}>{tier.name}</span>
            {!tier.is_active && <span className={styles.frozenBadge}>Inactive</span>}
        </td>
        <td>{sharedName ?? '—'}</td>
        <td className={styles.money}>{formatMoney(tier.price_cents)}</td>
        <td className={styles.money}>{tier.team_size.toLocaleString('en-US')}</td>
        <td className={styles.money}>{formatPassCount(tier.paid)}</td>
        <td className={styles.money}>{formatPassCount(tier.held)}</td>
        <td className={styles.money}>
            {formatPassCount(tier.remaining)}
            {tier.limited_by_shared_capacity && <span className={styles.updatedAgo}>Limited by shared capacity</span>}
        </td>
        <td className={styles.money}>{formatPassCount(tier.capacity)}</td>
    </tr>
);

const SharedPassCapacityRow = ({ shared }: { shared: StaffSharedPassCapacity }) => (
    <tr>
        <td>
            <span className={styles.eventName}>{shared.name}</span>
        </td>
        <td className={styles.money}>{formatPassCount(shared.paid)}</td>
        <td className={styles.money}>{formatPassCount(shared.held)}</td>
        <td className={styles.money}>{formatPassCount(shared.remaining)}</td>
        <td className={styles.money}>{formatPassCount(shared.capacity)}</td>
    </tr>
);

interface StaffPassTierCountsProps {
    passTiers: StaffPassTier[];
    sharedPassCapacities: StaffSharedPassCapacity[];
}

export const StaffPassTierCounts = ({ passTiers, sharedPassCapacities }: StaffPassTierCountsProps) => {
    const sharedNames = new Map(sharedPassCapacities.map((shared) => [shared.id, shared.name]));

    return (
        <>
            <section className={styles.card}>
                <div className={styles.cardHeader}>
                    <div>
                        <h2 className={styles.cardTitle}>Pass Tiers</h2>
                        <p className={styles.cardSubtitle}>
                            Held = unpaid pass orders still inside their 30-minute pass hold.
                        </p>
                    </div>
                </div>
                <div className={styles.tableWrap}>
                    <table className={styles.table} aria-label="Pass Tiers">
                        <thead>
                            <tr>
                                <th>Pass Tier</th>
                                <th>Shared Pass Capacity</th>
                                <th className={styles.money}>Price</th>
                                <th className={styles.money}>Team Size</th>
                                <CountColumnHeaders />
                            </tr>
                        </thead>
                        <tbody>
                            {passTiers.map((tier) => (
                                <PassTierRow
                                    key={tier.id}
                                    tier={tier}
                                    sharedName={
                                        tier.shared_pass_capacity_id === null
                                            ? null
                                            : (sharedNames.get(tier.shared_pass_capacity_id) ?? null)
                                    }
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {sharedPassCapacities.length > 0 && (
                <section className={styles.card}>
                    <div className={styles.cardHeader}>
                        <div>
                            <h2 className={styles.cardTitle}>Shared Pass Capacities</h2>
                            <p className={styles.cardSubtitle}>Limits shared by more than one pass tier.</p>
                        </div>
                    </div>
                    <div className={styles.tableWrap}>
                        <table className={styles.table} aria-label="Shared Pass Capacities">
                            <thead>
                                <tr>
                                    <th>Shared Pass Capacity</th>
                                    <CountColumnHeaders />
                                </tr>
                            </thead>
                            <tbody>
                                {sharedPassCapacities.map((shared) => (
                                    <SharedPassCapacityRow key={shared.id} shared={shared} />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </>
    );
};
