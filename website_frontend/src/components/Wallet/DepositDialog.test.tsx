import { render, screen, fireEvent } from '@testing-library/react';
import { DepositDialog } from './DepositDialog';
import apiClient from 'services/apiClient';
import { startDeposit } from 'services/wallet';
import { acceptPayment, confirmPayment, fakeElements, keepStripeLoading, rejectPayment } from 'test/fakeStripe';

jest.mock('hooks', () => ({ useCurrentUser: () => ({ profiles: [] }), useAuth: () => ({ session: null }) }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@stripe/stripe-js', () => ({ loadStripe: () => Promise.resolve(null) }));
jest.mock('@stripe/react-stripe-js', () => require('test/fakeStripe'));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;

// $20.00 is over $15, so the Deposit Fee is 5%.
const deposit = {
    depositId: 'd1',
    clientSecret: 'cs_1',
    amountCents: 2000,
    feeCents: 100,
    totalCents: 2100,
    status: 'pending',
};

const openDepositDialog = () => {
    const onClose = jest.fn();
    const onDeposited = jest.fn();
    render(<DepositDialog walletTotal={500} onClose={onClose} onDeposited={onDeposited} start={startDeposit} />);
    return { onClose, onDeposited };
};
const enterAmount = (value: string) =>
    fireEvent.change(screen.getByLabelText(/Amount to deposit/), { target: { value } });
const agreeToTerms = () => fireEvent.click(screen.getByRole('checkbox', { name: /can't be withdrawn/ }));
const continueButton = () => screen.getByRole('button', { name: 'Continue to payment' });
const submitAmount = (value: string) => {
    enterAmount(value);
    fireEvent.click(continueButton());
};
const reachPayStep = async () => {
    post.mockResolvedValue({ data: deposit });
    agreeToTerms();
    submitAmount('20');
    return screen.findByRole('button', { name: 'Pay $21.00' });
};
const idempotencyKeys = () => post.mock.calls.map(([, body]) => body.idempotencyKey);

describe('Deposit', () => {
    it('shows the fee, and starts the deposit only once the user agrees to the terms', async () => {
        openDepositDialog();
        enterAmount('20');
        expect(screen.getByText('uSync fee (5%)')).toBeInTheDocument();
        expect(screen.getByText('$1.00')).toBeInTheDocument();
        expect(screen.getByText('$21.00')).toBeInTheDocument();
        expect(continueButton()).toBeDisabled();

        await reachPayStep();
        expect(post).toHaveBeenCalledTimes(1);
        expect(post).toHaveBeenCalledWith('/wallet/deposits', {
            amountCents: 2000,
            idempotencyKey: expect.any(String),
        });
        expect(screen.getByTestId('stripe')).toHaveAttribute('data-client-secret', 'cs_1');
        expect(confirmPayment).not.toHaveBeenCalled();
    });

    it.each(['4.99', '1000.01', 'abc'])("won't take %s: deposits are $5 to $1,000", (value) => {
        openDepositDialog();
        agreeToTerms();
        enterAmount(value);
        expect(screen.getByText(/Enter an amount between/)).toBeInTheDocument();
        expect(continueButton()).toBeDisabled();
    });

    it.each(['5', '1000'])('takes %s, right on the limit', (value) => {
        openDepositDialog();
        agreeToTerms();
        enterAmount(value);
        expect(continueButton()).toBeEnabled();
    });

    it('retries the same amount as the same deposit, and a new amount as a new one', async () => {
        openDepositDialog();
        post.mockRejectedValue({ response: { status: 409, data: { detail: 'Over your daily limit' } } });
        agreeToTerms();
        submitAmount('20');
        expect(await screen.findByText('Over your daily limit')).toBeInTheDocument();
        fireEvent.click(continueButton());
        await screen.findByRole('button', { name: 'Continue to payment' });
        submitAmount('10');
        await screen.findByText('Over your daily limit');

        const [first, again, changed] = idempotencyKeys();
        expect(again).toBe(first);
        expect(changed).not.toBe(first);
    });

    it('starts a fresh deposit after the last one expired', async () => {
        openDepositDialog();
        post.mockRejectedValueOnce({ response: { status: 410, data: { detail: 'That deposit expired' } } });
        agreeToTerms();
        submitAmount('20');
        expect(await screen.findByText('That deposit expired')).toBeInTheDocument();
        post.mockResolvedValue({ data: deposit });
        fireEvent.click(continueButton());
        await screen.findByRole('button', { name: 'Pay $21.00' });
        expect(idempotencyKeys()[1]).not.toBe(idempotencyKeys()[0]);
    });

    it('never asks for a card for a deposit already paid in another tab', async () => {
        openDepositDialog();
        post.mockResolvedValue({ data: { ...deposit, status: 'succeeded' } });
        agreeToTerms();
        submitAmount('20');
        expect(await screen.findByText('$20.00 was added to your Deposited Funds.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Pay/ })).toBeNull();
    });

    it('shows why a card was declined and lets the user try again', async () => {
        const { onDeposited } = openDepositDialog();
        const pay = await reachPayStep();
        rejectPayment({ type: 'card_error', message: 'Your card was declined.' });
        fireEvent.click(pay);
        expect(await screen.findByText('Your card was declined.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Pay $21.00' })).toBeEnabled();
        expect(onDeposited).not.toHaveBeenCalled();
    });

    it("doesn't show Stripe's own wording for errors that aren't about the card", async () => {
        openDepositDialog();
        const pay = await reachPayStep();
        rejectPayment({ type: 'api_error', message: 'No such payment_intent: pi_123' });
        fireEvent.click(pay);
        expect(await screen.findByText('The payment did not go through. Please try again.')).toBeInTheDocument();
        expect(screen.queryByText(/pi_123/)).toBeNull();
    });

    it("can't be paid until Stripe has loaded", async () => {
        keepStripeLoading();
        openDepositDialog();
        expect(await reachPayStep()).toBeDisabled();
    });
});

describe('Deposit, once paid', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('waits for the money to reach the wallet before saying it was added', async () => {
        const { onDeposited } = openDepositDialog();
        const pay = await reachPayStep();
        acceptPayment();
        // Stripe has the payment, but our webhook hasn't landed until the second look.
        get.mockResolvedValueOnce({ data: { totalCents: 500 } }).mockResolvedValue({ data: { totalCents: 2500 } });
        fireEvent.click(pay);
        expect(confirmPayment).toHaveBeenCalledTimes(1);
        expect(confirmPayment).toHaveBeenCalledWith({
            elements: fakeElements,
            redirect: 'if_required',
            confirmParams: { return_url: 'http://localhost/?deposit=returned#wallet' },
        });
        expect(await screen.findByText(/Payment received/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Processing…' })).toBeDisabled();
        expect(
            await screen.findByText('$20.00 was added to your Deposited Funds.', {}, { timeout: 10000 }),
        ).toBeInTheDocument();
        expect(get).toHaveBeenCalledTimes(2);
        expect(onDeposited).toHaveBeenCalledTimes(1);
    });

    it("says the payment went through when the money is slow, so the user doesn't pay twice", async () => {
        const { onDeposited } = openDepositDialog();
        const pay = await reachPayStep();
        acceptPayment();
        get.mockResolvedValue({ data: { totalCents: 500 } });
        fireEvent.click(pay);
        expect(
            await screen.findByText(/Your payment went through\. It can take a minute/, {}, { timeout: 30000 }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Pay/ })).toBeNull();
        expect(onDeposited).toHaveBeenCalledTimes(1);
    });
});
