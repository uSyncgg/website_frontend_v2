import { Fragment, useState } from 'react';
import { PASS_ORDER_STATUSES } from 'services/staffPasses';
import type { StaffPassOrder, PassAnswers, PassOrderStatus, PassPlayer, StaffPassTier } from 'services/staffPasses';
import { getLoadErrorMessage } from 'utils/apiError';
import { formatMoney } from 'utils/moneyFormat';
import styles from './AdminAnalytics.module.css';
import orderStyles from './StaffPassOrders.module.css';

// The pass orders list on a listed LAN's pass page. The Stripe payment intent ID sits in an
// expandable detail so it's there when handling a refund without cluttering the list.

const COLUMN_COUNT = 10;

// Lowercase, as it reads in "3 refunded pass orders".
const STATUS_WORDS: Record<PassOrderStatus, string> = {
    paid: 'paid',
    pending: 'pending',
    payment_failed: 'payment failed',
    canceled: 'canceled',
    expired: 'expired',
    refunded: 'refunded',
};

// The backend stores a charged-back pass order as refunded, so the filter says where to find them.
const statusOptionLabel = (status: PassOrderStatus) => {
    const word = STATUS_WORDS[status];
    const label = word.charAt(0).toUpperCase() + word.slice(1);
    return status === 'refunded' ? `${label} (including chargebacks)` : label;
};

const toPassOrderStatus = (value: string) => PASS_ORDER_STATUSES.find((status) => status === value);

const StatusFilter = ({
    status,
    onStatusChange,
}: {
    status: PassOrderStatus;
    onStatusChange: (status: PassOrderStatus) => void;
}) => (
    <div className={styles.filterRow}>
        <label className={styles.filterLabel} htmlFor="pass-order-status">
            Status
        </label>
        <select
            id="pass-order-status"
            className={styles.select}
            value={status}
            onChange={(event) => {
                const chosen = toPassOrderStatus(event.target.value);
                if (chosen) onStatusChange(chosen);
            }}
        >
            {PASS_ORDER_STATUSES.map((option) => (
                <option key={option} value={option}>
                    {statusOptionLabel(option)}
                </option>
            ))}
        </select>
    </div>
);

const formatPaidAt = (iso: string | null) =>
    iso
        ? new Date(iso).toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
          })
        : 'Not paid';

const formatAnswer = (answer: string | boolean) => {
    if (typeof answer === 'boolean') return answer ? 'Yes' : 'No';
    return answer;
};

const NO_LABELS: Record<string, string> = {};

// The host may not have labelled every question, so an unlabelled answer shows its key.
const AnswerList = ({ answers, labels }: { answers: PassAnswers; labels: Record<string, string> }) => {
    const entries = Object.entries(answers);
    if (entries.length === 0) return null;
    return (
        <ul className={orderStyles.plainList}>
            {entries.map(([key, answer]) => (
                <li key={key}>
                    {labels[key] ?? key}: {formatAnswer(answer)}
                </li>
            ))}
        </ul>
    );
};

// Players are stored as the buyer sent them, so each field is checked before it's shown.
const PlayerItem = ({ player, socialLabels }: { player: PassPlayer; socialLabels: Record<string, string> }) => {
    const { gamertag, socials } = player;
    return (
        <li>
            <span className={orderStyles.gamertag}>{typeof gamertag === 'string' ? gamertag : 'No gamertag'}</span>
            {socials !== undefined && typeof socials !== 'string' && (
                <AnswerList answers={socials} labels={socialLabels} />
            )}
        </li>
    );
};

// A pass tier without a team has no team name; the contact username stands in for it.
const buyerName = (passOrder: StaffPassOrder) => passOrder.team_name ?? passOrder.contact_username ?? 'Unnamed buyer';

const PassOrderRow = ({ passOrder, tier }: { passOrder: StaffPassOrder; tier: StaffPassTier | undefined }) => {
    const [expanded, setExpanded] = useState(false);
    const name = buyerName(passOrder);
    const detailId = `pass-order-${passOrder.id}-details`;

    return (
        <Fragment>
            <tr>
                <th scope="row" className={orderStyles.rowHeader}>
                    {name}
                </th>
                <td>{passOrder.pass_tier}</td>
                <td>
                    <ul className={orderStyles.plainList}>
                        {passOrder.contact_username && <li>{passOrder.contact_username}</li>}
                        <li>{passOrder.contact_email}</li>
                        {passOrder.org_twitter && <li>{passOrder.org_twitter}</li>}
                    </ul>
                </td>
                <td>
                    <ul className={orderStyles.plainList}>
                        {passOrder.players.map((player, index) => (
                            // Players have no ID and are never reordered.
                            <PlayerItem
                                key={index}
                                player={player}
                                socialLabels={tier?.player_field_labels ?? NO_LABELS}
                            />
                        ))}
                    </ul>
                </td>
                <td>
                    <AnswerList
                        answers={passOrder.custom_field_answers}
                        labels={tier?.custom_field_labels ?? NO_LABELS}
                    />
                </td>
                <td className={orderStyles.nowrap}>{formatPaidAt(passOrder.paid_at)}</td>
                <td>{formatMoney(passOrder.price_cents)}</td>
                <td>{formatMoney(passOrder.platform_fee_cents)}</td>
                <td>{formatMoney(passOrder.total_cents)}</td>
                <td>
                    <span className={styles.status}>{passOrder.status}</span>
                    <button
                        type="button"
                        className={orderStyles.expandButton}
                        aria-expanded={expanded}
                        aria-controls={detailId}
                        aria-label={`${expanded ? 'Hide' : 'Show'} details for ${name}`}
                        onClick={() => setExpanded((open) => !open)}
                    >
                        {expanded ? 'Hide' : 'Details'}
                    </button>
                </td>
            </tr>
            {expanded && (
                <tr id={detailId}>
                    <td colSpan={COLUMN_COUNT}>
                        <dl className={orderStyles.details}>
                            <dt>Stripe payment intent ID</dt>
                            <dd>
                                <code>{passOrder.stripe_payment_intent_id ?? 'None'}</code>
                            </dd>
                        </dl>
                    </td>
                </tr>
            )}
        </Fragment>
    );
};

interface StaffPassOrdersProps {
    // The pass orders last loaded. While another status loads, or if it failed, they're from the
    // previous status, so they're hidden rather than shown under the new one.
    passOrders: StaffPassOrder[];
    passTiers: StaffPassTier[];
    status: PassOrderStatus;
    onStatusChange: (status: PassOrderStatus) => void;
    loading: boolean;
    loadError: unknown;
}

const PassOrderTable = ({ passOrders, passTiers }: { passOrders: StaffPassOrder[]; passTiers: StaffPassTier[] }) => {
    const tiersById = new Map(passTiers.map((tier) => [tier.id, tier]));
    return (
        <div className={styles.tableWrap}>
            <table className={styles.table} aria-labelledby="pass-orders-title">
                <thead>
                    <tr>
                        <th>Team / Buyer</th>
                        <th>Pass Tier</th>
                        <th>Contact</th>
                        <th>Players</th>
                        <th>Answers</th>
                        <th>Paid</th>
                        <th>Price</th>
                        <th>Platform Fee</th>
                        <th>Total</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    {passOrders.map((passOrder) => (
                        <PassOrderRow
                            key={passOrder.id}
                            passOrder={passOrder}
                            tier={tiersById.get(passOrder.pass_tier_id)}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    );
};

const PassOrderList = ({
    passOrders,
    passTiers,
    status,
    loading,
    loadError,
}: Omit<StaffPassOrdersProps, 'onStatusChange'>) => {
    const statusWord = STATUS_WORDS[status];
    if (loading) return <p className={styles.cardSubtitle}>Loading {statusWord} pass orders...</p>;
    if (loadError) {
        return (
            <p className={styles.error}>
                {getLoadErrorMessage(loadError, `Unable to load ${statusWord} pass orders right now.`)}
            </p>
        );
    }
    if (passOrders.length === 0) return <p className={styles.cardSubtitle}>No {statusWord} pass orders yet.</p>;
    return <PassOrderTable passOrders={passOrders} passTiers={passTiers} />;
};

export const StaffPassOrders = (props: StaffPassOrdersProps) => {
    const { passOrders, passTiers, status, onStatusChange, loading, loadError } = props;
    const loaded = !loading && !loadError;

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h2 className={styles.cardTitle} id="pass-orders-title">
                        Pass orders
                    </h2>
                    {loaded && (
                        <p className={styles.cardSubtitle}>
                            {passOrders.length.toLocaleString('en-US')} {STATUS_WORDS[status]}{' '}
                            {passOrders.length === 1 ? 'pass order' : 'pass orders'}
                        </p>
                    )}
                </div>
            </div>

            <StatusFilter status={status} onStatusChange={onStatusChange} />

            <PassOrderList
                passOrders={passOrders}
                passTiers={passTiers}
                status={status}
                loading={loading}
                loadError={loadError}
            />
        </section>
    );
};
