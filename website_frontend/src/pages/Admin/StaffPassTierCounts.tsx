import type { ReactNode } from 'react';
import type { StaffPassCounts, StaffPassTier, StaffSharedPassCapacity } from 'services/staffPasses';
import { formatMoney } from 'utils/moneyFormat';
import { formatPassCount } from 'utils/passCountFormat';
import styles from './AdminAnalytics.module.css';

// The backend counts from pass orders; this only displays them.

const CountColumnHeaders = () => (
    <>
        <th className={styles.money}>Paid</th>
        <th className={styles.money}>Held</th>
        <th className={styles.money}>Remaining</th>
        <th className={styles.money}>Capacity</th>
    </>
);

interface CountCellsProps {
    counts: StaffPassCounts & { remaining: number | null; capacity: number | null };
    remainingHint?: ReactNode;
}

const CountCells = ({ counts, remainingHint }: CountCellsProps) => (
    <>
        <td className={styles.money}>{formatPassCount(counts.paid)}</td>
        <td className={styles.money}>{formatPassCount(counts.held)}</td>
        <td className={styles.money}>
            {formatPassCount(counts.remaining)}
            {remainingHint}
        </td>
        <td className={styles.money}>{formatPassCount(counts.capacity)}</td>
    </>
);

const PassTierRow = ({
    tier,
    sharedPassCapacityName,
}: {
    tier: StaffPassTier;
    sharedPassCapacityName: string | null;
}) => (
    <tr>
        <td>
            <span className={styles.eventName}>{tier.name}</span>
            {!tier.is_active && <span className={styles.frozenBadge}>Inactive</span>}
        </td>
        <td>{sharedPassCapacityName ?? '—'}</td>
        <td className={styles.money}>{formatMoney(tier.price_cents)}</td>
        <td className={styles.money}>{tier.team_size.toLocaleString('en-US')}</td>
        <CountCells
            counts={tier}
            remainingHint={
                tier.limited_by_shared_capacity && <span className={styles.updatedAgo}>Limited by shared capacity</span>
            }
        />
    </tr>
);

const SharedPassCapacityRow = ({ sharedPassCapacity }: { sharedPassCapacity: StaffSharedPassCapacity }) => (
    <tr>
        <td>
            <span className={styles.eventName}>{sharedPassCapacity.name}</span>
        </td>
        <CountCells counts={sharedPassCapacity} />
    </tr>
);

interface StaffPassTierCountsProps {
    passTiers: StaffPassTier[];
    sharedPassCapacities: StaffSharedPassCapacity[];
}

export const StaffPassTierCounts = ({ passTiers, sharedPassCapacities }: StaffPassTierCountsProps) => {
    const sharedPassCapacityNames = new Map(
        sharedPassCapacities.map((sharedPassCapacity) => [sharedPassCapacity.id, sharedPassCapacity.name]),
    );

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
                                    sharedPassCapacityName={
                                        tier.shared_pass_capacity_id === null
                                            ? null
                                            : (sharedPassCapacityNames.get(tier.shared_pass_capacity_id) ?? null)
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
                                {sharedPassCapacities.map((sharedPassCapacity) => (
                                    <SharedPassCapacityRow
                                        key={sharedPassCapacity.id}
                                        sharedPassCapacity={sharedPassCapacity}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </>
    );
};
