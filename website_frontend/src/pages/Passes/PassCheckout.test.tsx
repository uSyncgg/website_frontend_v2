import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import PassesRoutes from 'routes/PassesRoutes';
import apiClient from 'services/apiClient';
import { acceptPayment, confirmPayment, fakeElements, keepStripeLoading, rejectPayment } from 'test/fakeStripe';
import { passSeconds } from 'test/settle';

// The pages import the components index, which pulls in the map library Jest can't load.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));
jest.mock('services/supabaseClient', () => ({ supabase: {} }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@stripe/stripe-js', () => ({ loadStripe: () => Promise.resolve(null) }));
jest.mock('@stripe/react-stripe-js', () => require('test/fakeStripe'));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;

interface PassTier {
    id: string;
    tier_name: string;
    price_cents: number;
    capacity: number | null;
    sold_count: number;
    is_active: boolean;
    requires_team: boolean;
    team_size: number;
    player_fields: { key: string; label: string; type: string; required: boolean }[];
    form_fields: never[];
    pool_id?: string;
    pool_capacity?: number;
    pool_sold_count?: number;
}

const teamTier: PassTier = {
    id: 'tier-team',
    tier_name: 'Team Pass',
    price_cents: 10000,
    capacity: 16,
    sold_count: 4,
    is_active: true,
    requires_team: true,
    team_size: 2,
    player_fields: [{ key: 'gamertag', label: 'Gamertag', type: 'text', required: true }],
    form_fields: [],
};
const spectator: PassTier = {
    id: 'tier-spec',
    tier_name: 'Spectator',
    price_cents: 2500,
    capacity: null,
    sold_count: 90,
    is_active: true,
    requires_team: false,
    team_size: 1,
    player_fields: [{ key: 'name', label: 'Name', type: 'text', required: true }],
    form_fields: [],
};
const receipt = {
    payment_status: 'pending',
    contact_email: 'ace@example.com',
    contact_username: 'Ace',
    team_name: 'Duo',
    player_info: [],
    custom_fields: {},
    event_path: null,
    price_snapshot_cents: 10000,
    fee_snapshot_cents: 500,
    total_snapshot_cents: 10500,
};
const ORDER = '/pass-orders/event-form-submission';
const INTENT = '/pass-orders/order-1/payment-intent';
const RECEIPT = '/pass-orders/order-1/receipt';
const PASSES = '/pass-orders/event/big-lan/passes';
const PAYMENT_PAGE = '/passes/order/order-1/payment';
const RECEIPT_PAGE = '/passes/order/order-1/receipt';
const OLD_PAYMENT_PAGE = '/passes/registration/order-1/payment';
const OLD_RECEIPT_PAGE = '/passes/registration/order-1/receipt';

interface ApiFailure {
    response: { status: number; data?: { detail: string } };
}
type ApiResult = { data: object } | { failure: ApiFailure };

const mockApi = (method: jest.Mock, resultFor: (path: string) => ApiResult | undefined) =>
    method.mockImplementation((path: string) => {
        const result = resultFor(path) ?? { failure: { response: { status: 404 } } };
        return 'failure' in result ? Promise.reject(result.failure) : Promise.resolve(result);
    });
const mockPosts = (results: Record<string, ApiResult>) => mockApi(post, (path) => results[path]);
const paymentIntent = { client_secret: 'cs_pass', total_snapshot_cents: 10500 };
const orders = () => post.mock.calls.filter(([path]) => path === ORDER);

const CurrentUrl = () => {
    const { pathname, search } = useLocation();
    return <output data-testid="url">{pathname + search}</output>;
};
const currentUrl = () => screen.getByTestId('url').textContent;

const visit = (
    url: string,
    {
        tiers = [teamTier, spectator],
        readReceipt = () => ({ data: receipt }),
    }: {
        tiers?: PassTier[];
        readReceipt?: () => ApiResult;
    } = {},
) => {
    mockApi(get, (path) => {
        if (path === RECEIPT) return readReceipt();
        return path === PASSES ? { data: tiers } : undefined;
    });
    render(
        <MemoryRouter initialEntries={[url]}>
            <CurrentUrl />
            <Routes>
                <Route path="/passes/*" element={<PassesRoutes />} />
            </Routes>
        </MemoryRouter>,
    );
};
const enterText = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });
const fillInTeam = async () => {
    enterText(await screen.findByLabelText(/Contact Email/), 'ace@example.com');
    enterText(screen.getByLabelText(/Team Name/), 'Duo');
    enterText(screen.getByLabelText(/Captain/), 'Ace');
    const [firstGamertag, secondGamertag] = screen.getAllByLabelText(/Gamertag/);
    enterText(firstGamertag, 'Ace#1');
    enterText(secondGamertag, 'Bee#2');
};
// Registration is entering a team in a hosted event, and a pass's slot is a pass hold, so pass pages say neither
// registration nor reservation.
const NOT_PASS_WORDING = /regist|reserv/i;
const expectNoRegistrationWording = () => expect(document.body.textContent).not.toMatch(NOT_PASS_WORDING);
const goToPayment = () => fireEvent.click(screen.getByRole('button', { name: 'Go to Payment' }));
const findPayButton = () => screen.findByRole('button', { name: 'Pay $105.00 now' });
const agreeToTerms = () => fireEvent.click(screen.getByRole('checkbox'));
const payOnPaymentPage = async () => {
    mockPosts({ [INTENT]: { data: paymentIntent } });
    visit(PAYMENT_PAGE);
    const payButton = await findPayButton();
    agreeToTerms();
    fireEvent.click(payButton);
};

describe('Buying a pass', () => {
    it('orders a team pass, then pays its total with the fee on top', async () => {
        mockPosts({ [ORDER]: { data: { pass_order_id: 'order-1' } }, [INTENT]: { data: paymentIntent } });
        visit('/passes/big-lan');
        await fillInTeam();
        expect(screen.getByText('$105.00')).toBeInTheDocument();
        goToPayment();

        const payButton = await findPayButton();
        expect(currentUrl()).toBe(PAYMENT_PAGE);
        expect(orders()).toEqual([
            [
                ORDER,
                {
                    pass_tier_id: 'tier-team',
                    team_name: 'Duo',
                    contact_username: 'Ace',
                    contact_email: 'ace@example.com',
                    org_twitter: null,
                    player_info: [
                        { gamertag: 'Ace#1', socials: {} },
                        { gamertag: 'Bee#2', socials: {} },
                    ],
                    custom_fields: {},
                },
            ],
        ]);
        expect(screen.getByTestId('stripe')).toHaveAttribute('data-client-secret', 'cs_pass');

        expect(payButton).toBeDisabled();
        agreeToTerms();
        acceptPayment();
        fireEvent.click(payButton);
        expect(confirmPayment).toHaveBeenCalledTimes(1);
        expect(confirmPayment).toHaveBeenCalledWith({
            elements: fakeElements,
            confirmParams: { return_url: `http://localhost${RECEIPT_PAGE}` },
        });
        // A second click while Stripe is redirecting could charge the buyer twice.
        expect(payButton).toBeDisabled();
    });

    it("orders the tier that's picked, with no team on a spectator pass", async () => {
        mockPosts({ [ORDER]: { data: { pass_order_id: 'order-1' } }, [INTENT]: { data: paymentIntent } });
        visit('/passes/big-lan');
        fireEvent.click(await screen.findByRole('radio', { name: /Spectator/ }));
        enterText(screen.getByLabelText(/Contact Email/), 'fan@example.com');
        enterText(screen.getByLabelText(/^Name/), 'Fan');
        expect(screen.queryByLabelText(/Team Name/)).toBeNull();
        goToPayment();
        await screen.findByRole('button', { name: /^Pay/ });
        expect(orders()[0][1]).toEqual(
            expect.objectContaining({ pass_tier_id: 'tier-spec', team_name: null, contact_username: 'Fan' }),
        );
    });

    it("doesn't order anything while required details are missing", async () => {
        visit('/passes/big-lan');
        await screen.findByLabelText(/Contact Email/);
        expectNoRegistrationWording();
        goToPayment();
        expect(await screen.findByText('Contact Email is required.')).toBeInTheDocument();
        expect(screen.getAllByText('Gamertag is required.')).toHaveLength(2);
        expect(post).not.toHaveBeenCalled();
    });

    it("won't sell a tier whose shared pass capacity is used up, even with its own left", async () => {
        visit('/passes/big-lan', {
            tiers: [{ ...teamTier, pool_id: 'pool', pool_capacity: 20, pool_sold_count: 20 }, spectator],
        });
        expect(await screen.findByRole('radio', { name: /Team Pass.*Sold Out/ })).toBeDisabled();
        await waitFor(() => expect(screen.getByRole('radio', { name: /Spectator/ })).toBeChecked());
    });

    it('marks a tier that sells out mid-form as sold out, keeping what the buyer typed', async () => {
        mockPosts({ [ORDER]: { failure: { response: { status: 409, data: { detail: 'This pass is sold out' } } } } });
        visit('/passes/big-lan');
        await fillInTeam();
        goToPayment();
        expect(await screen.findByText('This pass is sold out')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /Team Pass.*Sold Out/ })).toBeDisabled();
        expect(screen.getByLabelText(/Contact Email/)).toHaveValue('ace@example.com');
    });
});

describe('Paying for a pass', () => {
    const expired = /Your pass hold expired/;

    it("sends a buyer whose pass hold ran out back to that event's passes", async () => {
        mockPosts({ [INTENT]: { failure: { response: { status: 410 } } } });
        visit(PAYMENT_PAGE, { readReceipt: () => ({ data: { ...receipt, event_path: '/big-lan' } }) });
        expect(await screen.findByText(expired)).toBeInTheDocument();
        expect(await screen.findByRole('link', { name: 'Back to passes' })).toHaveAttribute('href', '/passes/big-lan');
        expect(screen.queryByTestId('stripe')).toBeNull();
        expectNoRegistrationWording();
    });

    it("sends a buyer who's already paying to their receipt", async () => {
        mockPosts({ [INTENT]: { failure: { response: { status: 409 } } } });
        visit(PAYMENT_PAGE);
        expect(await screen.findByText('Payment Processing')).toBeInTheDocument();
        expect(screen.queryByTestId('stripe')).toBeNull();
    });

    it('says the hold ran out when it does so while the card form is open', async () => {
        rejectPayment({ type: 'invalid_request_error', payment_intent: { status: 'canceled' } });
        await payOnPaymentPage();
        expect(await screen.findByText(expired)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/lans');
    });

    it('shows why a card was declined and lets the buyer try again', async () => {
        rejectPayment({ type: 'card_error', message: 'Your card was declined.' });
        await payOnPaymentPage();
        expect(await screen.findByText('Your card was declined.')).toBeInTheDocument();
        expect(await findPayButton()).toBeEnabled();
    });

    it('says the pass is held for 30 minutes from when the order was placed', async () => {
        mockPosts({ [INTENT]: { data: paymentIntent } });
        visit(PAYMENT_PAGE);
        await findPayButton();
        expect(
            screen.getByText(
                'Your pass is held for 30 minutes from when the order was placed. Complete payment before then to keep it.',
            ),
        ).toBeInTheDocument();
        expect(screen.getByRole('list')).not.toHaveTextContent(NOT_PASS_WORDING);
    });

    it('takes a buyer with an old registration payment link to the same pass order', async () => {
        mockPosts({ [INTENT]: { data: paymentIntent } });
        visit(OLD_PAYMENT_PAGE);
        expect(await findPayButton()).toBeInTheDocument();
        expect(currentUrl()).toBe(PAYMENT_PAGE);
    });

    it("can't be paid until Stripe has loaded", async () => {
        keepStripeLoading();
        mockPosts({ [INTENT]: { data: paymentIntent } });
        visit(PAYMENT_PAGE);
        const payButton = await findPayButton();
        agreeToTerms();
        expect(payButton).toBeDisabled();
    });
});

describe('Pass receipt', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    const paidReceipt = { ...receipt, payment_status: 'paid' };
    const failedReceipt = { ...receipt, payment_status: 'payment_failed' };
    const failedCheck: ApiResult = { failure: { response: { status: 500 } } };
    const receiptReads = () => get.mock.calls.filter(([path]) => path === RECEIPT).length;

    const expectOutcome = ({ heading, title, text }: { heading: string; title: string; text: string }) => {
        const headings = screen.getAllByRole('heading').map((element) => element.textContent);
        expect(headings).toEqual([heading, 'Pass Order Details', title]);
        expectNoRegistrationWording();
        expect(screen.getByText(text)).toBeInTheDocument();
        expect(screen.queryByTestId('check-icon')).toBeNull();
        expect(screen.getByDisplayValue('ace@example.com')).toBeInTheDocument();
        expect(screen.getByText('$105.00')).toBeInTheDocument();
    };

    it('keeps checking until the payment is confirmed, then stops', async () => {
        const readReceipt = jest
            .fn<ApiResult, []>()
            .mockReturnValueOnce({ data: receipt })
            .mockReturnValue({ data: paidReceipt });
        visit(RECEIPT_PAGE, { readReceipt });
        expect(await screen.findByText('Payment Processing')).toBeInTheDocument();
        expect(screen.queryByText('Payment Confirmed')).toBeNull();

        await passSeconds(60);
        expect(screen.getByText('Payment Confirmed')).toBeInTheDocument();
        expect(screen.getByText('$105.00')).toBeInTheDocument();
        expect(screen.getByTestId('check-icon')).toBeInTheDocument();
        expect(receiptReads()).toBe(2);
    });

    it('stops after five checks and promises an email, without saying the pass is paid', async () => {
        visit(RECEIPT_PAGE);
        await passSeconds(60);
        expect(screen.getByText(/taking a little longer than usual/)).toBeInTheDocument();
        expect(screen.queryByText('Payment Confirmed')).toBeNull();
        expect(receiptReads()).toBe(5);
    });

    it('keeps checking after a check fails', async () => {
        const readReceipt = jest
            .fn<ApiResult, []>()
            .mockReturnValueOnce({ data: receipt })
            .mockReturnValueOnce(failedCheck)
            .mockReturnValue({ data: paidReceipt });
        visit(RECEIPT_PAGE, { readReceipt });
        await passSeconds(60);
        expect(screen.getByText('Payment Confirmed')).toBeInTheDocument();
        expect(receiptReads()).toBe(3);
    });

    it('counts failed checks towards the five, then promises an email', async () => {
        const readReceipt = jest
            .fn<ApiResult, []>()
            .mockReturnValueOnce({ data: receipt })
            .mockReturnValue(failedCheck);
        visit(RECEIPT_PAGE, { readReceipt });
        await passSeconds(60);
        expect(screen.getByText(/taking a little longer than usual/)).toBeInTheDocument();
        expect(receiptReads()).toBe(5);
    });

    it('says a payment failed once the checks run out, and links to try again', async () => {
        visit(RECEIPT_PAGE, { readReceipt: () => ({ data: failedReceipt }) });
        expect(await screen.findByText(/Hang tight/)).toBeInTheDocument();
        expect(screen.queryByText('Payment Failed')).toBeNull();

        await passSeconds(60);
        expectOutcome({
            heading: 'Payment Failed',
            title: 'Payment Failed',
            text: "Your payment didn't go through. Try again soon, before your pass hold runs out. If you've just paid, refresh this page first.",
        });
        expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', PAYMENT_PAGE);
        expect(receiptReads()).toBe(5);
    });

    it('never says a payment failed if it is paid by the last check', async () => {
        const readReceipt = jest.fn<ApiResult, []>().mockReturnValue({ data: paidReceipt });
        for (let check = 1; check < 5; check += 1) readReceipt.mockReturnValueOnce({ data: failedReceipt });
        visit(RECEIPT_PAGE, { readReceipt });
        for (let second = 0; second < 10; second += 1) {
            await passSeconds(1);
            expect(screen.queryByText('Payment Failed')).toBeNull();
        }
        expect(screen.getByText('Payment Confirmed')).toBeInTheDocument();
        expect(receiptReads()).toBe(5);
    });

    it('says a payment failed at once if Stripe says so, but still confirms it if it is then paid', async () => {
        const readReceipt = jest
            .fn<ApiResult, []>()
            .mockReturnValueOnce({ data: failedReceipt })
            .mockReturnValue({ data: paidReceipt });
        visit(`${RECEIPT_PAGE}?redirect_status=failed`, { readReceipt });
        expect(await screen.findAllByText('Payment Failed')).toHaveLength(2);
        expect(receiptReads()).toBe(1);

        await passSeconds(60);
        expect(screen.getByText('Payment Confirmed')).toBeInTheDocument();
        expect(screen.queryByText('Payment Failed')).toBeNull();
        expect(screen.queryByRole('link', { name: 'Try again' })).toBeNull();
    });

    it('says a payment failed at once if Stripe says so before its webhook arrives, but still confirms it if it is then paid', async () => {
        const readReceipt = jest
            .fn<ApiResult, []>()
            .mockReturnValueOnce({ data: receipt })
            .mockReturnValue({ data: paidReceipt });
        visit(`${RECEIPT_PAGE}?redirect_status=failed`, { readReceipt });
        expect(await screen.findAllByText('Payment Failed')).toHaveLength(2);
        expect(receiptReads()).toBe(1);

        await passSeconds(60);
        expect(screen.getByText('Payment Confirmed')).toBeInTheDocument();
        expect(screen.queryByText('Payment Failed')).toBeNull();
    });

    it("never promises an email if Stripe says a payment failed and its webhook doesn't arrive", async () => {
        visit(`${RECEIPT_PAGE}?redirect_status=failed`);
        await passSeconds(60);
        expect(screen.getAllByText('Payment Failed')).toHaveLength(2);
        expect(screen.queryByText(/email your receipt/)).toBeNull();
        expect(screen.queryByTestId('check-icon')).toBeNull();
        expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', PAYMENT_PAGE);
        expect(receiptReads()).toBe(5);
    });

    it('says a payment failed if every check after that one fails', async () => {
        const readReceipt = jest
            .fn<ApiResult, []>()
            .mockReturnValueOnce({ data: failedReceipt })
            .mockReturnValue(failedCheck);
        visit(RECEIPT_PAGE, { readReceipt });
        await passSeconds(60);
        expect(screen.getAllByText('Payment Failed')).toHaveLength(2);
        expect(receiptReads()).toBe(5);
    });

    it.each(['expired', 'canceled'])(
        'says the pass hold ran out on an order that is %s, checking once',
        async (status) => {
            const releasedReceipt = { ...receipt, payment_status: status, event_path: '/big-lan' };
            visit(RECEIPT_PAGE, { readReceipt: () => ({ data: releasedReceipt }) });
            await passSeconds(60);
            expectOutcome({
                heading: 'Pass Not Purchased',
                title: 'Pass Hold Expired',
                text: 'Your pass hold ran out before your payment was confirmed, so your pass was released.',
            });
            expect(screen.getByRole('link', { name: 'Back to passes' })).toHaveAttribute('href', '/passes/big-lan');
            expect(receiptReads()).toBe(1);
        },
    );

    it("links an expired order back to events when its LAN's passes can't be linked", async () => {
        visit(RECEIPT_PAGE, { readReceipt: () => ({ data: { ...receipt, payment_status: 'expired' } }) });
        expect(await screen.findByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/lans');
    });

    it('says an order was refunded, checking once', async () => {
        visit(RECEIPT_PAGE, { readReceipt: () => ({ data: { ...receipt, payment_status: 'refunded' } }) });
        await passSeconds(60);
        expectOutcome({
            heading: 'Pass Refunded',
            title: 'Pass Refunded',
            text: 'This order was refunded, so the pass is no longer valid.',
        });
        expect(screen.queryByRole('link')).toBeNull();
        expect(receiptReads()).toBe(1);
    });

    it('lands a Stripe return to an old registration receipt URL on the same pass order, keeping its outcome', async () => {
        visit(`${OLD_RECEIPT_PAGE}?payment_intent=pi_1&redirect_status=failed`);
        expect(await screen.findAllByText('Payment Failed')).toHaveLength(2);
        expect(currentUrl()).toBe(`${RECEIPT_PAGE}?payment_intent=pi_1&redirect_status=failed`);
        expect(receiptReads()).toBe(1);
    });

    it("says why when the receipt can't be loaded", async () => {
        visit(RECEIPT_PAGE, {
            readReceipt: () => ({ failure: { response: { status: 404, data: { detail: 'Pass order not found' } } } }),
        });
        expect(await screen.findByText('Pass order not found')).toBeInTheDocument();
        expect(screen.queryByText('Payment Confirmed')).toBeNull();
    });
});
