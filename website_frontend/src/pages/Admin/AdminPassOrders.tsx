import { Fragment, useState } from 'react';
import type { AdminPassOrder, PassAnswers, PassPlayer } from 'services/adminPasses';
import { formatMoney } from 'utils/moneyFormat';
import styles from './AdminAnalytics.module.css';
import orderStyles from './AdminPassOrders.module.css';

// The pass orders list on a listed LAN's pass page. The Stripe payment intent ID sits in an
// expandable detail so it's there when handling a refund without cluttering the list.

const COLUMN_COUNT = 10;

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

const AnswerList = ({ answers }: { answers: PassAnswers }) => {
    const entries = Object.entries(answers);
    if (entries.length === 0) return null;
    return (
        <ul className={orderStyles.plainList}>
            {entries.map(([key, answer]) => (
                <li key={key}>
                    {key}: {formatAnswer(answer)}
                </li>
            ))}
        </ul>
    );
};

// Players are stored as the buyer sent them, so each field is checked before it's shown.
const PlayerItem = ({ player }: { player: PassPlayer }) => {
    const { gamertag, socials } = player;
    return (
        <li>
            <span className={orderStyles.gamertag}>{typeof gamertag === 'string' ? gamertag : 'No gamertag'}</span>
            {socials !== undefined && typeof socials !== 'string' && <AnswerList answers={socials} />}
        </li>
    );
};

// A pass tier without a team has no team name; the contact username stands in for it.
const buyerName = (passOrder: AdminPassOrder) => passOrder.team_name ?? passOrder.contact_username ?? 'Unnamed buyer';

const PassOrderRow = ({ passOrder }: { passOrder: AdminPassOrder }) => {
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
                            <PlayerItem key={index} player={player} />
                        ))}
                    </ul>
                </td>
                <td>
                    <AnswerList answers={passOrder.custom_field_answers} />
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

export const AdminPassOrders = ({ passOrders }: { passOrders: AdminPassOrder[] }) => (
    <section className={styles.card}>
        <div className={styles.cardHeader}>
            <div>
                <h2 className={styles.cardTitle} id="pass-orders-title">
                    Pass orders
                </h2>
                <p className={styles.cardSubtitle}>
                    {passOrders.length.toLocaleString('en-US')} paid{' '}
                    {passOrders.length === 1 ? 'pass order' : 'pass orders'}
                </p>
            </div>
        </div>

        {passOrders.length === 0 ? (
            <p className={styles.cardSubtitle}>No paid pass orders yet.</p>
        ) : (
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
                            <PassOrderRow key={passOrder.id} passOrder={passOrder} />
                        ))}
                    </tbody>
                </table>
            </div>
        )}
    </section>
);
