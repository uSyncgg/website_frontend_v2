import { useCallback, useEffect, useState } from 'react';
import { ProfileCard } from 'components/ProfileCard/ProfileCard';
import { bracketUrl } from 'routes/routePaths';
import {
    useWallet,
    refreshWallet,
    getWalletHistory,
    startDeposit,
    waitForDeposit,
    KIND_LABELS,
    BUCKET_LABELS,
    AUTO_PAY_DAYS,
    setAutoPay,
} from 'services/wallet';
import { formatMoney } from 'utils/moneyFormat';
import { Link } from 'react-router';
import { getApiErrorMessage } from 'utils/apiError';
import { DepositDialog } from './DepositDialog';
import { WithdrawDialog } from './WithdrawDialog';
import hostStyles from 'pages/Host/Host.module.css';
import styles from './Wallet.module.css';

const when = (iso) =>
    new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// The wallet on your own profile (never shown on anyone else's): both balances, deposits,
// withdrawals, and the history of every movement. A Pending Withdrawal line shows only while
// some Earnings are waiting to be sent (here only, not in the navbar).
export const WalletCard = () => {
    const { wallet, error } = useWallet(true);
    const [depositing, setDepositing] = useState(false);
    const [withdrawing, setWithdrawing] = useState(false);
    const [history, setHistory] = useState(null);
    const [nextBefore, setNextBefore] = useState(null);
    const [historyError, setHistoryError] = useState('');
    const [autoPayDays, setAutoPayDays] = useState(30);
    const [autoPayBusy, setAutoPayBusy] = useState(false);
    const [autoPayError, setAutoPayError] = useState('');

    const changeAutoPay = async (days) => {
        setAutoPayBusy(true);
        setAutoPayError('');
        try {
            await setAutoPay(days);
        } catch (err) {
            setAutoPayError(getApiErrorMessage(err));
        }
        setAutoPayBusy(false);
    };

    const loadHistory = useCallback(async (before = null) => {
        try {
            const page = await getWalletHistory(before);
            setHistory((h) => (before ? [...(h ?? []), ...page.items] : page.items));
            setNextBefore(page.nextBefore);
            setHistoryError('');
        } catch (err) {
            setHistoryError(getApiErrorMessage(err));
        }
    }, []);

    useEffect(() => {
        loadHistory();
        // Back from a payment method that redirected: wait for Stripe's webhook to land.
        const params = new URLSearchParams(window.location.search);
        if (params.get('deposit') === 'returned' && params.get('redirect_status') === 'succeeded') {
            refreshWallet()
                .then((w) => waitForDeposit(w?.totalCents ?? 0, { tries: 5 }))
                .then(() => loadHistory());
        }
    }, [loadHistory]);

    // Linked to from the navbar and notifications as #wallet.
    const loaded = !!wallet;
    useEffect(() => {
        if (loaded && window.location.hash === '#wallet')
            document.getElementById('wallet')?.scrollIntoView({ behavior: 'smooth' });
    }, [loaded]);

    if (!wallet) {
        return error ? (
            <ProfileCard title="Wallet">
                <p className={styles.private}>{error}</p>
            </ProfileCard>
        ) : null;
    }

    const pending = wallet.pendingWithdrawalCents ?? 0;
    // One withdrawal at a time, only from Earnings, never while frozen.
    const withdrawBlocked = wallet.frozen
        ? 'Your wallet is frozen.'
        : pending > 0
          ? 'You already have a pending withdrawal.'
          : wallet.earningsCents <= 0
            ? 'You have no Earnings to withdraw.'
            : '';

    return (
        <div id="wallet" className={styles.wallet}>
            <ProfileCard
                title="Wallet"
                action={
                    <div className={styles.walletActions}>
                        <button
                            type="button"
                            className={hostStyles.ghostBtn}
                            disabled={!!withdrawBlocked}
                            title={withdrawBlocked || undefined}
                            onClick={() => setWithdrawing(true)}
                        >
                            Withdraw
                        </button>
                        <button type="button" className={hostStyles.primaryBtn} onClick={() => setDepositing(true)}>
                            Deposit
                        </button>
                    </div>
                }
            >
                {wallet.frozen && (
                    <p className={styles.frozen}>
                        Your wallet is frozen because a deposit was disputed with your bank. You can't enter paid events
                        or withdraw until it's back to $0 or more. Contact uSync support if you think this is a mistake.
                    </p>
                )}
                <div className={styles.balances}>
                    <div className={styles.balance}>
                        <span className={styles.balanceLabel}>Deposited funds</span>
                        <span className={styles.balanceValue}>{formatMoney(wallet.depositedCents)}</span>
                        <span className={styles.balanceHint}>For entry fees. Can't be withdrawn.</span>
                    </div>
                    <div className={styles.balance}>
                        <span className={styles.balanceLabel}>Earnings</span>
                        <span className={styles.balanceValue}>{formatMoney(wallet.earningsCents)}</span>
                        <span className={styles.balanceHint}>Prizes and host payouts. Withdrawable.</span>
                    </div>
                    {pending > 0 && (
                        <div className={`${styles.balance} ${styles.balanceWide}`}>
                            <span className={styles.balanceLabel}>Pending withdrawal</span>
                            <span className={styles.balanceValue}>{formatMoney(pending)}</span>
                            <span className={styles.balanceHint}>
                                On its way to you: it should arrive in 3 - 5 business days. It can't be spent while it's
                                pending.
                            </span>
                        </div>
                    )}
                </div>
                <span className={styles.private}>Only you can see your wallet.</span>

                <div className={styles.autoPay}>
                    <span className={styles.balanceLabel}>Auto-Pay</span>
                    {wallet.autoPayUntil ? (
                        <p className={styles.autoPayText}>
                            On until{' '}
                            {new Date(wallet.autoPayUntil).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                            })}
                            . Your team captains can pay your entry fees from this wallet when they sign you up.
                        </p>
                    ) : (
                        <p className={styles.autoPayText}>
                            Off. Turn it on so your team captains can pay your entry fee from this wallet when they sign
                            the team up with "each player pays".
                        </p>
                    )}
                    <div className={styles.autoPayControls}>
                        <select
                            className={hostStyles.select}
                            value={autoPayDays}
                            onChange={(e) => setAutoPayDays(Number(e.target.value))}
                            aria-label="How long Auto-Pay stays on"
                            disabled={autoPayBusy}
                        >
                            {AUTO_PAY_DAYS.map((d) => (
                                <option key={d} value={d}>
                                    For {d} days
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            className={hostStyles.ghostBtn}
                            disabled={autoPayBusy}
                            onClick={() => changeAutoPay(autoPayDays)}
                        >
                            {wallet.autoPayUntil ? 'Extend' : 'Turn on'}
                        </button>
                        {wallet.autoPayUntil && (
                            <button
                                type="button"
                                className={hostStyles.ghostBtn}
                                disabled={autoPayBusy}
                                onClick={() => changeAutoPay(0)}
                            >
                                Turn off
                            </button>
                        )}
                    </div>
                    {autoPayError && <p className={hostStyles.fieldError}>{autoPayError}</p>}
                </div>

                {historyError && <p className={hostStyles.fieldError}>{historyError}</p>}
                {history && history.length === 0 && (
                    <p className={styles.private} style={{ marginTop: 12 }}>
                        No activity yet.
                    </p>
                )}
                {history && history.length > 0 && (
                    <ul className={styles.history} aria-label="Wallet history">
                        {history.map((item) => (
                            <li key={item.id} className={styles.historyRow}>
                                <span>
                                    <span className={styles.historyWhat}>
                                        {KIND_LABELS[item.kind] ?? item.kind}
                                        {item.eventName && (
                                            <>
                                                {' '}
                                                ·{' '}
                                                {item.eventId ? (
                                                    <Link to={bracketUrl(item.eventId)}>{item.eventName}</Link>
                                                ) : (
                                                    item.eventName
                                                )}
                                            </>
                                        )}
                                    </span>
                                    <span className={styles.historyMeta}>
                                        {when(item.createdAt)} · {BUCKET_LABELS[item.bucket] ?? item.bucket}
                                        {item.reason ? ` · ${item.reason}` : ''}
                                    </span>
                                </span>
                                <span className={item.amountCents > 0 ? styles.plus : styles.minus}>
                                    {item.amountCents > 0 ? '+' : ''}
                                    {formatMoney(item.amountCents)}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
                {nextBefore && (
                    <button
                        type="button"
                        className={hostStyles.ghostBtn}
                        style={{ marginTop: 10 }}
                        onClick={() => loadHistory(nextBefore)}
                    >
                        Show more
                    </button>
                )}
            </ProfileCard>

            {withdrawing && (
                <WithdrawDialog
                    earningsCents={wallet.earningsCents}
                    onRequested={() => loadHistory()}
                    onClose={() => setWithdrawing(false)}
                />
            )}

            {depositing && (
                <DepositDialog
                    walletTotal={wallet.totalCents}
                    start={startDeposit}
                    onDeposited={() => loadHistory()}
                    onClose={() => setDepositing(false)}
                />
            )}
        </div>
    );
};
