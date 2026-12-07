import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { WalletCard } from './WalletCard';
import apiClient from 'services/apiClient';
import { clearWallet } from 'services/wallet';
import { passSeconds } from 'test/settle';

jest.mock('hooks', () => ({ useCurrentUser: () => ({ profiles: [] }), useAuth: () => ({ session: null }) }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@stripe/stripe-js', () => ({ loadStripe: () => Promise.resolve(null) }));
jest.mock('@stripe/react-stripe-js', () => require('test/fakeStripe'));

const get = apiClient.get as jest.Mock;

const walletHolding = (cents: number) => ({
    totalCents: cents,
    depositedCents: cents,
    earningsCents: 0,
    frozen: false,
});
const depositMade = {
    id: 'h1',
    kind: 'deposit',
    bucket: 'deposited',
    amountCents: 2000,
    createdAt: '2030-01-01T00:00:00Z',
};
const READS_BEFORE_POLLING = 2;

const walletReads = () => get.mock.calls.filter(([path]) => path === '/wallet').length;

const returnFromStripe = async (redirectStatus: string, readsUntilCredited: number) => {
    window.history.replaceState(null, '', `/profile?deposit=returned&redirect_status=${redirectStatus}#wallet`);
    const credited = () => walletReads() > readsUntilCredited;
    get.mockImplementation((path: string) =>
        Promise.resolve({
            data:
                path === '/wallet'
                    ? walletHolding(credited() ? 2500 : 500)
                    : { items: credited() ? [depositMade] : [], nextBefore: null },
        }),
    );
    render(
        <MemoryRouter>
            <WalletCard />
        </MemoryRouter>,
    );
    expect(await screen.findByText('No activity yet.')).toBeInTheDocument();
    expect(screen.getByText('$5.00')).toBeInTheDocument();
};

describe('Back from a deposit that redirected', () => {
    const { scrollIntoView } = Element.prototype;

    beforeEach(() => {
        jest.useFakeTimers();
        clearWallet();
        // jsdom has no layout, so it doesn't provide this.
        Element.prototype.scrollIntoView = () => {};
    });
    afterEach(() => {
        jest.useRealTimers();
        Element.prototype.scrollIntoView = scrollIntoView;
        window.history.replaceState(null, '', '/');
    });

    it('shows the money and the deposit once they reach the wallet, then stops checking', async () => {
        await returnFromStripe('succeeded', READS_BEFORE_POLLING + 1);
        await passSeconds(60);
        expect(screen.getByText('$25.00')).toBeInTheDocument();
        expect(within(screen.getByRole('list', { name: 'Wallet history' })).getByText('+$20.00')).toBeInTheDocument();
        expect(walletReads()).toBe(READS_BEFORE_POLLING + 2);
    });

    it('stops after five checks when the money is slow', async () => {
        await returnFromStripe('succeeded', Infinity);
        await passSeconds(60);
        expect(walletReads()).toBe(READS_BEFORE_POLLING + 5);
    });

    it("doesn't wait for money when the payment failed", async () => {
        await returnFromStripe('failed', Infinity);
        await passSeconds(60);
        expect(walletReads()).toBe(1);
    });
});
