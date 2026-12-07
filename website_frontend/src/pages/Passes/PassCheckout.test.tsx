import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import PassesRoutes from 'routes/PassesRoutes';
import apiClient from 'services/apiClient';
import { apiGetFrom } from 'test/bracketFixtures';
import { confirmPayment } from 'test/fakeStripe';

// The pages import the components index, which pulls in the map library Jest can't load.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));
jest.mock('services/supabaseClient', () => ({ supabase: {} }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@stripe/stripe-js', () => ({ loadStripe: () => Promise.resolve(null) }));
jest.mock('@stripe/react-stripe-js', () => require('test/fakeStripe'));

const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;

const teamTier = {
    id: 'tier-team', tier_name: 'Team Pass', price_cents: 10000, capacity: 16, sold_count: 4, is_active: true,
    requires_team: true, team_size: 2, player_fields: [{ key: 'gamertag', label: 'Gamertag', type: 'text', required: true }], form_fields: [],
};
const spectator = {
    id: 'tier-spec', tier_name: 'Spectator', price_cents: 2500, capacity: null, sold_count: 90, is_active: true,
    requires_team: false, team_size: 1, player_fields: [{ key: 'name', label: 'Name', type: 'text', required: true }], form_fields: [],
};
const receipt = { price_snapshot_cents: 10000, fee_snapshot_cents: 500 };
const ORDER = '/event-registration/event-form-submission';
const INTENT = '/event-registration/reg-1/payment-intent';

// POST path -> response data, or a { response } to fail with.
const onPost = (routes: Record<string, any>) => post.mockImplementation((path: string) =>
    (routes[path]?.response ? Promise.reject(routes[path]) : Promise.resolve({ data: routes[path] })));
const intent = { client_secret: 'cs_pass', total_snapshot_cents: 10500 };
const orders = () => post.mock.calls.filter(([path]) => path === ORDER);

const visit = (url: string, tiers: object[] = [teamTier, spectator]) => {
    get.mockImplementation(apiGetFrom({
        '/event-registration/event/big-lan/passes': tiers,
        '/event-registration/reg-1/receipt': receipt,
    }));
    render(
        <MemoryRouter initialEntries={[url]}>
            <Routes><Route path="/passes/*" element={<PassesRoutes />} /></Routes>
        </MemoryRouter>
    );
};
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
const fillInTeam = async () => {
    type(await screen.findByLabelText(/Contact Email/), 'ace@example.com');
    type(screen.getByLabelText(/Team Name/), 'Duo');
    type(screen.getByLabelText(/Captain/), 'Ace');
    const [one, two] = screen.getAllByLabelText(/Gamertag/);
    type(one, 'Ace#1');
    type(two, 'Bee#2');
};
const goToPayment = () => fireEvent.click(screen.getByRole('button', { name: 'Go to Payment' }));

describe('Buying a pass', () => {
    it('orders a team pass, then pays its total with the fee on top', async () => {
        onPost({ [ORDER]: { registration_id: 'reg-1' }, [INTENT]: intent });
        visit('/passes/big-lan');
        await fillInTeam();
        expect(screen.getByText('$105.00')).toBeInTheDocument();
        goToPayment();

        const pay = await screen.findByRole('button', { name: 'Pay $105.00 now' });
        expect(orders()).toEqual([[ORDER, {
            pass_tier_id: 'tier-team', team_name: 'Duo', contact_username: 'Ace', contact_email: 'ace@example.com', org_twitter: null,
            player_info: [{ gamertag: 'Ace#1', socials: {} }, { gamertag: 'Bee#2', socials: {} }], custom_fields: {},
        }]]);
        expect(screen.getByTestId('stripe')).toHaveAttribute('data-client-secret', 'cs_pass');

        expect(pay).toBeDisabled();
        fireEvent.click(screen.getByRole('checkbox'));
        confirmPayment.mockResolvedValue({});
        fireEvent.click(pay);
        await waitFor(() => expect(confirmPayment).toHaveBeenCalledTimes(1));
        expect(confirmPayment.mock.calls[0][0].confirmParams.return_url).toBe('http://localhost/passes/registration/reg-1/receipt');
        await screen.findByRole('button', { name: 'Pay $105.00 now' });
    });

    it("orders the tier that's picked, with no team on a spectator pass", async () => {
        onPost({ [ORDER]: { registration_id: 'reg-1' }, [INTENT]: intent });
        visit('/passes/big-lan');
        fireEvent.click(await screen.findByRole('radio', { name: /Spectator/ }));
        type(screen.getByLabelText(/Contact Email/), 'fan@example.com');
        type(screen.getByLabelText(/^Name/), 'Fan');
        expect(screen.queryByLabelText(/Team Name/)).toBeNull();
        goToPayment();
        await screen.findByRole('button', { name: /^Pay/ });
        expect(orders()[0][1]).toEqual(expect.objectContaining({ pass_tier_id: 'tier-spec', team_name: null, contact_username: 'Fan' }));
    });

    it("doesn't order anything while required details are missing", async () => {
        visit('/passes/big-lan');
        await screen.findByLabelText(/Contact Email/);
        goToPayment();
        expect(await screen.findByText('Contact Email is required.')).toBeInTheDocument();
        expect(screen.getAllByText('Gamertag is required.')).toHaveLength(2);
        expect(post).not.toHaveBeenCalled();
    });

    it("won't sell a tier whose shared pass capacity is used up, even with its own left", async () => {
        visit('/passes/big-lan', [{ ...teamTier, pool_id: 'pool', pool_capacity: 20, pool_sold_count: 20 }, spectator]);
        expect(await screen.findByRole('radio', { name: /Team Pass.*Sold Out/ })).toBeDisabled();
        await waitFor(() => expect(screen.getByRole('radio', { name: /Spectator/ })).toBeChecked());
    });

    it('marks a tier that sells out mid-form as sold out, keeping what the buyer typed', async () => {
        onPost({ [ORDER]: { response: { status: 409, data: { detail: 'This pass is sold out' } } } });
        visit('/passes/big-lan');
        await fillInTeam();
        goToPayment();
        expect(await screen.findByText('This pass is sold out')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /Team Pass.*Sold Out/ })).toBeDisabled();
        expect(screen.getByLabelText(/Contact Email/)).toHaveValue('ace@example.com');
    });
});

describe('Paying for a pass', () => {
    const expired = /Your reservation expired/;

    it('sends a buyer whose pass hold ran out back to that event\'s passes', async () => {
        onPost({ [ORDER]: { registration_id: 'reg-1' }, [INTENT]: { response: { status: 410 } } });
        visit('/passes/big-lan');
        await fillInTeam();
        goToPayment();
        expect(await screen.findByText(expired)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Register again' })).toHaveAttribute('href', '/passes/big-lan');
        expect(screen.queryByTestId('stripe')).toBeNull();
    });

    it('says the hold ran out when it does so while the card form is open', async () => {
        onPost({ [INTENT]: intent });
        visit('/passes/registration/reg-1/payment');
        const pay = await screen.findByRole('button', { name: 'Pay $105.00 now' });
        fireEvent.click(screen.getByRole('checkbox'));
        confirmPayment.mockResolvedValue({ error: { type: 'invalid_request_error', payment_intent: { status: 'canceled' } } });
        fireEvent.click(pay);
        expect(await screen.findByText(expired)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Back to events' })).toHaveAttribute('href', '/lans');
    });

    it('shows why a card was declined and lets the buyer try again', async () => {
        onPost({ [INTENT]: intent });
        visit('/passes/registration/reg-1/payment');
        const pay = await screen.findByRole('button', { name: 'Pay $105.00 now' });
        fireEvent.click(screen.getByRole('checkbox'));
        confirmPayment.mockResolvedValue({ error: { type: 'card_error', message: 'Your card was declined.' } });
        fireEvent.click(pay);
        expect(await screen.findByText('Your card was declined.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Pay $105.00 now' })).toBeEnabled();
    });
});
