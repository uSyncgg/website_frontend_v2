import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { passesUrl } from 'routes/routePaths';
import paymentStyles from 'components/PaymentComponent/PaymentComponent.module.css';

export const CheckoutLink = ({ to, children }: { to: string; children: ReactNode }) => (
    <Link
        to={to}
        className={paymentStyles.paymentButton}
        style={{ display: 'inline-block', boxSizing: 'border-box', textDecoration: 'none' }}
    >
        {children}
    </Link>
);

export const BackToPassesLink = ({ eventPath }: { eventPath: string | null | undefined }) =>
    eventPath ? (
        <CheckoutLink to={passesUrl(eventPath)}>Back to passes</CheckoutLink>
    ) : (
        <CheckoutLink to="/lans">Back to events</CheckoutLink>
    );
