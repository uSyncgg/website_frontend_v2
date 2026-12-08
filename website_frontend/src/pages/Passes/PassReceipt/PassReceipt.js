import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { FaCheckCircle } from 'react-icons/fa';
import styles from '../../Payment/GeneralPaymentForm/GeneralPaymentForm.module.css';
import formStyles from 'components/PaymentForm/PaymentForm.module.css';
import receiptStyles from 'components/Receipt/Receipt.module.css';
import pageStyles from './PassReceipt.module.css';
import { BackToPassesLink, CheckoutLink } from '../CheckoutLink';
import { CheckoutSteps, LoadingWheel } from 'components';
import { getEventReceipt } from 'services/event_registration';
import { getApiErrorMessage } from 'utils/apiError';
import { humanizeKey } from 'utils/humanize';
import { formatMoney } from 'utils/moneyFormat';

const STEPS = ['Registration', 'Payment', 'Confirmation'];
const PAID_STATUSES = ['paid', 'succeeded', 'complete', 'completed'];
const RELEASED_STATUSES = ['expired', 'canceled'];
const FINAL_STATUSES = [...PAID_STATUSES, ...RELEASED_STATUSES, 'refunded'];
const POLL_INTERVAL_MS = 2000;
const MAX_POLL_ATTEMPTS = 5;

const getStatus = (receipt) => (receipt?.payment_status || '').toLowerCase();

const getOutcome = ({ status, gaveUp, stripeSaysFailed }) => {
    if (PAID_STATUSES.includes(status)) {
        return {
            heading: "You're All Set",
            title: 'Payment Confirmed',
            text: 'A confirmation has been sent to your email.',
            showCheckIcon: true,
        };
    }
    if (RELEASED_STATUSES.includes(status)) {
        return {
            heading: 'Pass Not Purchased',
            title: 'Pass Hold Expired',
            // Doesn't say "you weren't charged": a released order can be paid late, then refunded.
            text: 'Your pass hold ran out before your payment was confirmed, so your pass was released.',
            link: 'backToPasses',
        };
    }
    if (status === 'refunded') {
        return {
            heading: 'Pass Refunded',
            title: 'Pass Refunded',
            // Doesn't say who sent the money back: chargebacks are `refunded` too.
            text: 'This order was refunded, so the pass is no longer valid.',
        };
    }
    // A buyer who was declined and then paid is still `payment_failed` until Stripe's webhook arrives.
    if (status === 'payment_failed' && (gaveUp || stripeSaysFailed)) {
        return {
            heading: 'Payment Failed',
            title: 'Payment Failed',
            text: "Your payment didn't go through. Try again soon, before your pass hold runs out. If you've just paid, refresh this page first.",
            link: 'tryAgain',
        };
    }
    return {
        heading: 'Finalizing Your Payment',
        title: 'Payment Processing',
        text: gaveUp
            ? "This is taking a little longer than usual — we'll email your receipt as soon as it's confirmed."
            : 'Hang tight while we confirm your payment...',
        showCheckIcon: true,
    };
};

function PassReceipt() {
    const { registrationId } = useParams();
    const [searchParams] = useSearchParams();
    const [receipt, setReceipt] = useState(null);
    const [error, setError] = useState(null);
    const [gaveUp, setGaveUp] = useState(false);

    useEffect(() => {
        let cancelled = false;
        let timeoutId;
        let hasLoaded = false;
        let checks = 0;
        setReceipt(null);
        setError(null);
        setGaveUp(false);

        const checkAgainOrGiveUp = () => {
            if (checks < MAX_POLL_ATTEMPTS) {
                timeoutId = setTimeout(poll, POLL_INTERVAL_MS);
            } else {
                setGaveUp(true);
            }
        };

        const poll = () => {
            checks += 1;
            getEventReceipt({ registration_id: registrationId })
                .then((data) => {
                    if (cancelled) return;
                    hasLoaded = true;
                    setReceipt(data);
                    if (!FINAL_STATUSES.includes(getStatus(data))) checkAgainOrGiveUp();
                })
                .catch((err) => {
                    if (cancelled) return;
                    if (hasLoaded) {
                        checkAgainOrGiveUp();
                    } else {
                        setError(getApiErrorMessage(err));
                    }
                });
        };

        poll();

        return () => {
            cancelled = true;
            clearTimeout(timeoutId);
        };
    }, [registrationId]);

    const outcome = getOutcome({
        status: getStatus(receipt),
        gaveUp,
        stripeSaysFailed: searchParams.get('redirect_status') === 'failed',
    });
    const players = receipt?.player_info || [];
    const customFieldEntries = Object.entries(receipt?.custom_fields || {});

    return (
        <div className="standardContainer">
            <div className={styles.checkoutHeader}>
                <p className={styles.eyebrow}>Secure Checkout</p>
                <h1 className={styles.eventTitle}>{outcome.heading}</h1>
                <CheckoutSteps active={3} steps={STEPS} />
            </div>

            {error && !receipt ? (
                <p style={{ textAlign: 'center', color: 'white', fontSize: '1.25rem', padding: '2rem 0' }}>{error}</p>
            ) : !receipt ? (
                <LoadingWheel />
            ) : (
                <div className={styles.generalFormContainer}>
                    {/* Recap of what was submitted - mirrors GeneralPaymentReceipt's disabled left-column form */}
                    <div className={styles.sectionOneForm}>
                        <div className={formStyles.formContainer}>
                            <h1 className={formStyles.formTitle}>Registration Details</h1>
                            <div className={`${styles.formGrid} ${pageStyles.fieldsGrid}`}>
                                <div>
                                    <label className={formStyles.requiredLabel}>Contact Email</label>
                                    <input
                                        className={formStyles.input}
                                        value={receipt.contact_email}
                                        disabled
                                        readOnly
                                    />
                                </div>

                                {receipt.org_twitter && (
                                    <div>
                                        <label className={formStyles.requiredLabel}>Org Twitter</label>
                                        <input
                                            className={formStyles.input}
                                            value={receipt.org_twitter}
                                            disabled
                                            readOnly
                                        />
                                    </div>
                                )}

                                {receipt.team_name && (
                                    <div>
                                        <label className={formStyles.requiredLabel}>Team Name</label>
                                        <input
                                            className={formStyles.input}
                                            value={receipt.team_name}
                                            disabled
                                            readOnly
                                        />
                                    </div>
                                )}

                                {receipt.contact_username && (
                                    <div>
                                        <label className={formStyles.requiredLabel}>Captain</label>
                                        <input
                                            className={formStyles.input}
                                            value={receipt.contact_username}
                                            disabled
                                            readOnly
                                        />
                                    </div>
                                )}

                                {players.map((player, i) => {
                                    const playerPrefix = players.length > 1 ? `Player ${i + 1} ` : '';

                                    return (
                                        <React.Fragment key={i}>
                                            <div>
                                                <label className={formStyles.requiredLabel}>
                                                    {playerPrefix}Gamertag
                                                </label>
                                                <input
                                                    className={formStyles.input}
                                                    value={player.gamertag || ''}
                                                    disabled
                                                    readOnly
                                                />
                                            </div>
                                            {Object.entries(player.socials || {}).map(([platform, handle]) => (
                                                <div key={platform}>
                                                    <label className={formStyles.requiredLabel}>
                                                        {playerPrefix}
                                                        {humanizeKey(platform)}
                                                    </label>
                                                    <input
                                                        className={formStyles.input}
                                                        value={handle || ''}
                                                        disabled
                                                        readOnly
                                                    />
                                                </div>
                                            ))}
                                        </React.Fragment>
                                    );
                                })}

                                {customFieldEntries.map(([key, value]) => (
                                    <div key={key}>
                                        <label className={formStyles.requiredLabel}>{humanizeKey(key)}</label>
                                        <input className={formStyles.input} value={String(value)} disabled readOnly />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className={styles.sectionTwoForm}>
                        <div className={receiptStyles.secondContainer}>
                            <div className={receiptStyles.cartContainer}>
                                {outcome.showCheckIcon && (
                                    <div className={receiptStyles.successBadge} data-testid="check-icon">
                                        <FaCheckCircle />
                                    </div>
                                )}
                                <h1 className={receiptStyles.title}>{outcome.title}</h1>
                                <p className={receiptStyles.subtitle}>{outcome.text}</p>

                                <div className={receiptStyles.cartItem}>
                                    <span>Pass Price</span>
                                    <span>{formatMoney(receipt.price_snapshot_cents)}</span>
                                </div>
                                <div className={receiptStyles.cartItem}>
                                    <span>Platform Fee</span>
                                    <span>{formatMoney(receipt.fee_snapshot_cents)}</span>
                                </div>

                                <hr className={receiptStyles.cartDivider} />

                                <div className={receiptStyles.cartTotal}>
                                    <span>Price Total</span>
                                    <span className={receiptStyles.totalValue}>
                                        {formatMoney(receipt.total_snapshot_cents)}
                                    </span>
                                </div>

                                {outcome.link && (
                                    <div className={pageStyles.link}>
                                        {outcome.link === 'tryAgain' ? (
                                            <CheckoutLink to={`/passes/registration/${registrationId}/payment`}>
                                                Try again
                                            </CheckoutLink>
                                        ) : (
                                            <BackToPassesLink eventPath={receipt.event_path} />
                                        )}
                                    </div>
                                )}

                                {/* Event branding (logo/header) isn't modeled on the backend yet - add it here once it is. */}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default PassReceipt;
