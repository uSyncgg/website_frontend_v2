import type { ReactNode } from 'react';

// Stands in for @stripe/react-stripe-js: the real card form is an iframe from Stripe's servers.
// Use with jest.mock('@stripe/react-stripe-js', () => require('test/fakeStripe')), and mock
// loadStripe too so nothing is fetched. Set what paying does with confirmPayment.mockResolvedValue;
// CRA resets mocks between tests.
export const confirmPayment = jest.fn();
const stripe = { confirmPayment };
const elements = {};

export const Elements = ({ options, children }: { options: { clientSecret: string }; children: ReactNode }) => (
    <div data-testid="stripe" data-client-secret={options.clientSecret}>{children}</div>
);
export const PaymentElement = () => <div>Card form</div>;
export const useStripe = () => stripe;
export const useElements = () => elements;
