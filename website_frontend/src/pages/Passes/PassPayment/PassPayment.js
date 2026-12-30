import React, { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { environment } from 'config/environment';
import styles from '../PassCheckout.module.css';
import { passReceiptUrl } from 'routes/routePaths';
import { BackToPassesLink } from '../CheckoutLink';
import { CheckoutSteps, PaymentCart, LoadingWheel } from 'components';
import { NestedPaymentComponent } from 'components/PaymentComponent/NestedPaymentComponent';
import { stripeAppearance, stripeLoader } from 'utils/stripeAppearance';
import { createPaymentIntent } from 'services/pass_orders';
import { usePassOrderReceipt } from 'hooks';
import { getApiErrorMessage } from 'utils/apiError';

const STEPS = ['Pass', 'Payment', 'Confirmation'];

// Must match PASS_HOLD_MINUTES in the backend (app/services/__init__.py).
const HOLD_MINUTES = 30;
const EXPIRED_MESSAGE = 'Your pass hold expired, so your pass was released. Please order it again.';
const CHECKOUT_STATUS = {
    LOADING: 'loading',
    READY: 'ready',
    HOLD_EXPIRED: 'holdExpired',
    PAID_OR_PROCESSING: 'paidOrProcessing',
    ERROR: 'error',
};
const messageStyle = { textAlign: 'center', color: 'white', fontSize: '1.25rem', padding: '2rem 0' };

function PassPayment() {
    // LIVE key. Must stay inside the component (not module scope): CRA
    // bundles every page into one main.js, so a top-level call here runs on
    // every route load - including react-snap's prerender crawl of pages
    // that never render this component - and throws when the env var isn't
    // set there.
    const stripePromise = loadStripe(environment.REACT_APP_STRIPE_PK);

    const { passOrderId } = useParams();
    const [checkoutStatus, setCheckoutStatus] = useState(CHECKOUT_STATUS.LOADING);
    const [clientSecret, setClientSecret] = useState('');
    const [total, setTotal] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');

    const { data: receipt, loading: receiptLoading } = usePassOrderReceipt(passOrderId);

    useEffect(() => {
        let cancelled = false;
        setCheckoutStatus(CHECKOUT_STATUS.LOADING);

        createPaymentIntent({ pass_order_id: passOrderId })
            .then((data) => {
                if (cancelled) return;
                setClientSecret(data.client_secret);
                setTotal(data.total_snapshot_cents);
                setCheckoutStatus(CHECKOUT_STATUS.READY);
            })
            .catch((err) => {
                if (cancelled) return;
                const responseStatus = err?.response?.status;
                // 410: the unpaid pass order's pass hold ran out and its slot was released.
                if (responseStatus === 410) {
                    setCheckoutStatus(CHECKOUT_STATUS.HOLD_EXPIRED);
                } else if (responseStatus === 409) {
                    setCheckoutStatus(CHECKOUT_STATUS.PAID_OR_PROCESSING);
                } else {
                    setErrorMessage(getApiErrorMessage(err));
                    setCheckoutStatus(CHECKOUT_STATUS.ERROR);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [passOrderId]);

    const receiptPath = passReceiptUrl(passOrderId);
    const returnUrl = `${window.location.origin}${receiptPath}`;

    // Replaces this page, so Back doesn't return here and redirect again.
    if (checkoutStatus === CHECKOUT_STATUS.PAID_OR_PROCESSING) return <Navigate to={receiptPath} replace />;

    return (
        <div className="standardContainer">
            <div className={styles.checkoutHeader}>
                <p className={styles.eyebrow}>Secure Checkout</p>
                <h1 className={styles.eventTitle}>Payment</h1>
                <CheckoutSteps active={2} steps={STEPS} />
            </div>

            <div className={styles.generalFormContainer}>
                <div className={styles.sectionOneForm}>
                    {checkoutStatus === CHECKOUT_STATUS.HOLD_EXPIRED ? (
                        <div style={{ textAlign: 'center' }}>
                            <p style={messageStyle}>{EXPIRED_MESSAGE}</p>
                            {!receiptLoading && <BackToPassesLink eventPath={receipt?.event_path} />}
                        </div>
                    ) : checkoutStatus === CHECKOUT_STATUS.ERROR ? (
                        <p style={messageStyle}>{errorMessage}</p>
                    ) : checkoutStatus === CHECKOUT_STATUS.LOADING ? (
                        <LoadingWheel />
                    ) : (
                        <>
                            <p
                                style={{
                                    textAlign: 'center',
                                    color: 'rgba(255, 255, 255, .7)',
                                    fontSize: '.9rem',
                                    margin: '0 0 1rem',
                                }}
                            >
                                Your pass is held for {HOLD_MINUTES} minutes from when the order was placed. Complete
                                payment before then to keep it.
                            </p>
                            <Elements
                                options={{ clientSecret, appearance: stripeAppearance, loader: stripeLoader }}
                                stripe={stripePromise}
                            >
                                <NestedPaymentComponent
                                    price={total}
                                    returnUrl={returnUrl}
                                    onIntentCanceled={() => setCheckoutStatus(CHECKOUT_STATUS.HOLD_EXPIRED)}
                                />
                            </Elements>
                        </>
                    )}
                </div>

                <div className={styles.sectionTwoForm}>
                    {receipt && (
                        <PaymentCart
                            passCents={receipt.price_snapshot_cents}
                            feeCents={receipt.fee_snapshot_cents}
                            eventName={'Your Event Pass'}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

export default PassPayment;
