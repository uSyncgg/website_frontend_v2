import { useRef, useState } from 'react';
import { adminGetWallet, adminAdjustWallet, adminRefundDeposit, newIdempotencyKey } from 'services/wallet';
import { formatMoney, parseMoneyInput } from 'utils/moneyFormat';
import { getApiErrorMessage } from 'utils/apiError';
import hostStyles from 'pages/Host/Host.module.css';
import styles from './AdminAnalytics.module.css';
import { AdminWithdrawals } from './AdminWithdrawals';
import { AdminWallets } from './AdminWallets';
import { useAdminWalletSummary } from 'hooks/useAdminAnalytics';

// Finance tab of /admin/analytics: wallet tools for admins allowed to manage money
// (admins.can_manage_money). The Wallets table lists every wallet with totals; pick one there or
// look an account up by email, then:
//   - credit or debit its Deposited Funds by hand (e.g. a wired guaranteed prize), with a reason
//     and a reference; never Earnings, so wired money can't become withdrawable;
//   - refund one of its deposits to the card (amount + fee), while that much is still deposited.
// Every action is audit logged, emailed to uSync, and the user is notified. Other admins get a 403.

const DepositRow = ({ deposit, onRefund, busy }) => (
    <tr>
        <td>
            {new Date(deposit.createdAt).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
            })}
        </td>
        <td>
            {formatMoney(deposit.amountCents)} + {formatMoney(deposit.feeCents)}
        </td>
        <td>{deposit.status}</td>
        <td>
            {deposit.status === 'succeeded' && (
                <button type="button" className={hostStyles.ghostBtn} disabled={busy} onClick={() => onRefund(deposit)}>
                    Refund
                </button>
            )}
        </td>
    </tr>
);

export const AdminFinanceTab = () => {
    const [email, setEmail] = useState('');
    const [wallet, setWallet] = useState(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const summary = useAdminWalletSummary();
    const toolsRef = useRef(null);
    // key: one per adjustment, so a double click or a retried request posts it once. A new one
    // is made after each success and whenever the form changes.
    const [move, setMove] = useState(() => ({
        direction: 'credit',
        amount: '',
        reason: '',
        reference: '',
        key: newIdempotencyKey(),
    }));
    const edit = (field) => (value) => setMove((m) => ({ ...m, [field]: value, key: newIdempotencyKey() }));

    const run = async (action, success) => {
        setBusy(true);
        setError('');
        setNotice('');
        try {
            setWallet(await action());
            if (success) {
                setNotice(success);
                summary.reload();
            }
            setBusy(false);
            return true;
        } catch (err) {
            setError(getApiErrorMessage(err));
            setBusy(false);
            return false;
        }
    };

    const lookUp = (e) => {
        e.preventDefault();
        if (email.trim()) run(() => adminGetWallet(email.trim()));
    };

    const pick = (picked) => {
        setEmail(picked);
        run(() => adminGetWallet(picked));
        toolsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const amountCents = parseMoneyInput(move.amount);
    const canMove = wallet && amountCents > 0 && move.reason.trim().length >= 3 && move.reference.trim();

    const adjust = (e) => {
        e.preventDefault();
        if (!canMove) return;
        const verb = move.direction === 'credit' ? 'Add' : 'Remove';
        if (
            !window.confirm(
                `${verb} ${formatMoney(amountCents)} ${move.direction === 'credit' ? 'to' : 'from'} ${wallet.email}'s Deposited Funds?`,
            )
        )
            return;
        run(
            () =>
                adminAdjustWallet({
                    email: wallet.email,
                    direction: move.direction,
                    amountCents,
                    reason: move.reason.trim(),
                    reference: move.reference.trim(),
                    idempotencyKey: move.key,
                }),
            `${verb === 'Add' ? 'Added' : 'Removed'} ${formatMoney(amountCents)}.`,
        ).then((ok) => {
            if (ok) setMove((m) => ({ ...m, amount: '', reason: '', reference: '', key: newIdempotencyKey() }));
        });
    };

    const refund = (deposit) => {
        const total = deposit.amountCents + deposit.feeCents;
        const reason = window.prompt(
            `Refund ${formatMoney(total)} to the card for this deposit? Reason (optional):`,
            '',
        );
        if (reason === null) return;
        run(() => adminRefundDeposit(deposit.id, reason), `Refunded ${formatMoney(total)}.`);
    };

    return (
        <>
            <AdminWithdrawals />
            <AdminWallets {...summary} onPick={pick} />
            <section className={styles.card} ref={toolsRef}>
                <h2 className={styles.cardTitle}>Wallet tools</h2>
                <p className={styles.cardSubtitle}>
                    For admins allowed to manage money. Every action is logged, emailed to uSync, and the user is
                    notified.
                </p>

                <form onSubmit={lookUp} className={hostStyles.btnRow} style={{ margin: '1rem 0' }}>
                    <input
                        className={styles.input}
                        type="email"
                        placeholder="Account email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-label="Account email"
                    />
                    <button type="submit" className={hostStyles.primaryBtn} disabled={busy || !email.trim()}>
                        Look up
                    </button>
                </form>

                {error && <p className={styles.error}>{error}</p>}
                {notice && (
                    <p className={hostStyles.fieldHint} role="status">
                        {notice}
                    </p>
                )}

                {wallet && (
                    <>
                        <dl className={hostStyles.detailList}>
                            <dt>Account</dt>
                            <dd>{wallet.email}</dd>
                            <dt>Deposited funds</dt>
                            <dd>{formatMoney(wallet.depositedCents)}</dd>
                            <dt>Earnings</dt>
                            <dd>{formatMoney(wallet.earningsCents)}</dd>
                            <dt>Pending withdrawal</dt>
                            <dd>{formatMoney(wallet.pendingWithdrawalCents ?? 0)}</dd>
                            <dt>Frozen</dt>
                            <dd>
                                {wallet.frozen ? `Yes, since ${new Date(wallet.frozenAt).toLocaleDateString()}` : 'No'}
                            </dd>
                        </dl>

                        <h3 className={styles.cardTitle} style={{ marginTop: '1.5rem' }}>
                            Adjust Deposited Funds
                        </h3>
                        <form onSubmit={adjust} className={hostStyles.form}>
                            <div className={hostStyles.segmented} role="radiogroup" aria-label="Direction">
                                {[
                                    ['credit', 'Add (credit)'],
                                    ['debit', 'Remove (debit)'],
                                ].map(([value, label]) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={move.direction === value}
                                        className={`${hostStyles.segment} ${move.direction === value ? hostStyles.segmentActive : ''}`}
                                        onClick={() => edit('direction')(value)}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <input
                                className={styles.input}
                                inputMode="decimal"
                                placeholder="Amount, e.g. 2500.00"
                                value={move.amount}
                                onChange={(e) => edit('amount')(e.target.value)}
                                aria-label="Amount"
                            />
                            <input
                                className={styles.input}
                                placeholder="Reason (the user sees this)"
                                value={move.reason}
                                onChange={(e) => edit('reason')(e.target.value)}
                                aria-label="Reason"
                            />
                            <input
                                className={styles.input}
                                placeholder="Reference, e.g. wire confirmation number (internal)"
                                value={move.reference}
                                onChange={(e) => edit('reference')(e.target.value)}
                                aria-label="Reference"
                            />
                            <div>
                                <button type="submit" className={hostStyles.primaryBtn} disabled={busy || !canMove}>
                                    {move.direction === 'credit' ? 'Add funds' : 'Remove funds'}
                                </button>
                            </div>
                        </form>

                        <h3 className={styles.cardTitle} style={{ marginTop: '1.5rem' }}>
                            Recent deposits
                        </h3>
                        {wallet.deposits.length === 0 ? (
                            <p className={styles.cardSubtitle}>No deposits.</p>
                        ) : (
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>When</th>
                                        <th>Amount + fee</th>
                                        <th>Status</th>
                                        <th aria-label="Actions" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {wallet.deposits.map((d) => (
                                        <DepositRow key={d.id} deposit={d} onRefund={refund} busy={busy} />
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </>
                )}
            </section>
        </>
    );
};
