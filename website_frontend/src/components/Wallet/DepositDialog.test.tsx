import { render, screen, fireEvent } from '@testing-library/react';
import { DepositDialog } from './DepositDialog';
import apiClient from 'services/apiClient';
import { startDeposit } from 'services/wallet';
import { confirmPayment } from 'test/fakeStripe';

jest.mock('hooks', () => ({ useCurrentUser: () => ({ profiles: [] }), useAuth: () => ({ session: null }) }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@stripe/stripe-js', () => ({ loadStripe: () => Promise.resolve(null) }));
jest.mock('@stripe/react-stripe-js', () => require('test/fakeStripe'));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;

// $20.00 is over $15, so the Deposit Fee is 5%.
const deposit = { depositId: 'd1', clientSecret: 'cs_1', amountCents: 2000, feeCents: 100, totalCents: 2100, status: 'pending' };
const declined = (type: string, message: string) => ({ error: { type, message } });

const open = () => {
    const onClose = jest.fn();
    const onDeposited = jest.fn();
    render(<DepositDialog walletTotal={500} onClose={onClose} onDeposited={onDeposited} start={startDeposit} />);
    return { onClose, onDeposited };
};
const amount = (value: string) => fireEvent.change(screen.getByLabelText(/Amount to deposit/), { target: { value } });
const agree = () => fireEvent.click(screen.getByRole('checkbox', { name: /can't be withdrawn/ }));
const next = () => screen.getByRole('button', { name: 'Continue to payment' });
const toPayment = async () => {
    post.mockResolvedValue({ data: deposit });
    amount('20');
    agree();
    fireEvent.click(next());
    return screen.findByRole('button', { name: 'Pay $21.00' });
};
const keys = () => post.mock.calls.map(([, body]) => body.idempotencyKey);

describe('Deposit', () => {
    it('shows the fee, then charges the total only after the user agrees to the terms', async () => {
        open();
        amount('20');
        expect(screen.getByText('uSync fee (5%)')).toBeInTheDocument();
        expect(screen.getByText('$1.00')).toBeInTheDocument();
        expect(screen.getByText('$21.00')).toBeInTheDocument();
        expect(next()).toBeDisabled();

        await toPayment();
        expect(post).toHaveBeenCalledTimes(1);
        expect(post).toHaveBeenCalledWith('/wallet/deposits', { amountCents: 2000, idempotencyKey: expect.any(String) });
        expect(screen.getByTestId('stripe')).toHaveAttribute('data-client-secret', 'cs_1');
        expect(confirmPayment).not.toHaveBeenCalled();
    });

    it.each(['4.99', '1000.01', 'abc'])("won't take %s: deposits are $5 to $1,000", (value) => {
        open();
        agree();
        amount(value);
        expect(screen.getByText(/Enter an amount between/)).toBeInTheDocument();
        expect(next()).toBeDisabled();
    });

    it.each(['5', '1000'])('takes %s, right on the limit', (value) => {
        open();
        agree();
        amount(value);
        expect(next()).toBeEnabled();
    });

    it('retries the same amount as the same deposit, and a new amount as a new one', async () => {
        open();
        post.mockRejectedValue({ response: { status: 409, data: { detail: 'Over your daily limit' } } });
        agree();
        amount('20');
        fireEvent.click(next());
        expect(await screen.findByText('Over your daily limit')).toBeInTheDocument();
        fireEvent.click(next());
        await screen.findByRole('button', { name: 'Continue to payment' });
        amount('10');
        fireEvent.click(next());
        await screen.findByText('Over your daily limit');

        const [first, again, changed] = keys();
        expect(again).toBe(first);
        expect(changed).not.toBe(first);
    });

    it('starts a fresh deposit after the last one expired', async () => {
        open();
        post.mockRejectedValueOnce({ response: { status: 410, data: { detail: 'That deposit expired' } } });
        agree();
        amount('20');
        fireEvent.click(next());
        expect(await screen.findByText('That deposit expired')).toBeInTheDocument();
        post.mockResolvedValue({ data: deposit });
        fireEvent.click(next());
        await screen.findByRole('button', { name: 'Pay $21.00' });
        expect(keys()[1]).not.toBe(keys()[0]);
    });

    it('never asks for a card for a deposit already paid in another tab', async () => {
        open();
        post.mockResolvedValue({ data: { ...deposit, status: 'succeeded' } });
        amount('20');
        agree();
        fireEvent.click(next());
        expect(await screen.findByText('$20.00 was added to your Deposited Funds.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Pay/ })).toBeNull();
    });

    it('shows why a card was declined and lets the user try again', async () => {
        const { onDeposited } = open();
        const pay = await toPayment();
        confirmPayment.mockResolvedValue(declined('card_error', 'Your card was declined.'));
        fireEvent.click(pay);
        expect(await screen.findByText('Your card was declined.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Pay $21.00' })).toBeEnabled();
        expect(onDeposited).not.toHaveBeenCalled();
    });

    it("doesn't show Stripe's own wording for errors that aren't about the card", async () => {
        open();
        const pay = await toPayment();
        confirmPayment.mockResolvedValue(declined('api_error', 'No such payment_intent: pi_123'));
        fireEvent.click(pay);
        expect(await screen.findByText('The payment did not go through. Please try again.')).toBeInTheDocument();
        expect(screen.queryByText(/pi_123/)).toBeNull();
    });
});

describe('Deposit, once paid', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('waits for the money to reach the wallet before saying it was added', async () => {
        const { onDeposited } = open();
        const pay = await toPayment();
        confirmPayment.mockResolvedValue({});
        // Stripe has the payment, but our webhook hasn't landed until the second look.
        get.mockResolvedValueOnce({ data: { totalCents: 500 } }).mockResolvedValue({ data: { totalCents: 2500 } });
        fireEvent.click(pay);
        expect(await screen.findByText(/Payment received/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Processing…' })).toBeDisabled();
        expect(await screen.findByText('$20.00 was added to your Deposited Funds.', {}, { timeout: 10000 })).toBeInTheDocument();
        expect(get).toHaveBeenCalledTimes(2);
        expect(onDeposited).toHaveBeenCalledTimes(1);
    });

    it("says the payment went through when the money is slow, so the user doesn't pay twice", async () => {
        open();
        const pay = await toPayment();
        confirmPayment.mockResolvedValue({});
        get.mockResolvedValue({ data: { totalCents: 500 } });
        fireEvent.click(pay);
        expect(await screen.findByText(/Your payment went through\. It can take a minute/, {}, { timeout: 30000 })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Pay/ })).toBeNull();
    });
});
