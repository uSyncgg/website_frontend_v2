import type { ReactNode } from 'react';
import type { PaymentIntent, StripeError } from '@stripe/stripe-js';

// Stands in for @stripe/react-stripe-js: the real card form is an iframe from Stripe's servers.
// Use with jest.mock('@stripe/react-stripe-js', () => require('test/fakeStripe')), and mock
// loadStripe too so nothing is fetched.

interface ConfirmPaymentOptions {
    elements: object;
    redirect?: 'always' | 'if_required';
    confirmParams: { return_url: string };
}
export interface PaymentError extends Pick<StripeError, 'type' | 'message'> {
    payment_intent?: Pick<PaymentIntent, 'status'>;
}
interface PaymentResult {
    error?: PaymentError;
}

export const confirmPayment = jest.fn<Promise<PaymentResult>, [ConfirmPaymentOptions]>();
export const fakeElements = { name: 'fake Stripe elements' };
const stripe = { confirmPayment };

// Unless told `if_required`, Stripe leaves for return_url on success, so its promise never resolves.
export const acceptPayment = () =>
    confirmPayment.mockImplementation(({ redirect }) =>
        redirect === 'if_required' ? Promise.resolve({}) : new Promise<PaymentResult>(() => {}),
    );
export const rejectPayment = (error: PaymentError) => confirmPayment.mockResolvedValue({ error });

let isLoaded = true;
export const keepStripeLoading = () => {
    isLoaded = false;
};
beforeEach(() => {
    isLoaded = true;
});

export const Elements = ({ options, children }: { options: { clientSecret: string }; children: ReactNode }) => (
    <div data-testid="stripe" data-client-secret={options.clientSecret}>
        {children}
    </div>
);
export const PaymentElement = () => <div>Card form</div>;
// Like the real hooks, both are null until Stripe's script has loaded.
export const useStripe = () => (isLoaded ? stripe : null);
export const useElements = () => (isLoaded ? fakeElements : null);
