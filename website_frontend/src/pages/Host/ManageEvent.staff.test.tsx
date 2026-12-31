import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import apiClient from 'services/apiClient';
import type { HostedEvent } from 'services/brackets';
import { apiError } from 'test/fakeEventApi';
import { apiGetFrom } from 'test/bracketFixtures';
import { eventAdmin, hostedEvent, hostedEventMoney } from 'test/hostedEvent';
import { renderPages } from 'test/renderPages';
import type { ApiResponse, ApiSchema } from 'types/api';
import { EventQueue } from './EventQueue';
import { EventOverview, ManageEvent } from './ManageEvent';

// uSync staff can run an event they neither own nor help with, and its manage page says in what role they act (#389).

jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), patch: jest.fn() },
}));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const get = jest.mocked(apiClient.get);
const patch = jest.mocked(apiClient.patch);

const ace: ApiSchema<'OwnProfileSummary'> = {
    type: 'player',
    username: 'Ace',
    public_id: 'ace',
    bracket_hosting: false,
};
const me: ApiResponse<'/users/me', 'get'> = { verified: false, default_profile: ace, profiles: [ace] };

const ACTING_AS_STAFF = "You're managing this event as uSync staff.";
const EVENT_ADMIN = "You're an admin for this event.";

const owner: Partial<HostedEvent> = { isEventOwner: true, canChangeHostsMoney: true };
const eventAdminAce: Partial<HostedEvent> = {
    isEventOwner: false,
    canChangeHostsMoney: true,
    admins: [eventAdmin('Ace', 'accepted')],
};
const staff: Partial<HostedEvent> = {
    isEventOwner: false,
    canChangeHostsMoney: false,
    admins: [eventAdmin('Zyphr', 'accepted')],
};
const staffWithMoneyAccess: Partial<HostedEvent> = { ...staff, canChangeHostsMoney: true };

const guaranteed = hostedEventMoney({
    prizeFunding: 'guaranteed',
    guaranteeCents: 50000,
    payoutStructure: [10000],
});
const entryFunded = hostedEventMoney({
    entryFeeCents: 1000,
    prizeFunding: 'entry_funded',
    hostCutBps: 1000,
    payoutStructure: [10000],
});

// The event store outlives each test, so each one has its own event id.
let eventCount = 0;

type Answers = { currentUser?: () => Promise<unknown>; queue?: ApiSchema<'QueueOut'> };

const openManagePage = async (
    overrides: Partial<HostedEvent>,
    { currentUser = () => Promise.resolve({ data: me }), queue }: Answers = {},
) => {
    eventCount += 1;
    const event = hostedEvent({ id: `evt-role-${eventCount}`, stage: 'registration', ...overrides });
    const answered = apiGetFrom({
        [`/brackets/${event.id}`]: event,
        [`/brackets/${event.id}/issues`]: queue,
        '/brackets/meta': { games: [], formats: [] },
    });
    get.mockImplementation((path) => (path === '/users/me' ? currentUser() : answered(path)));
    patch.mockResolvedValue({ data: event });
    renderPages(
        <CurrentUserProvider>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route index element={<EventOverview />} />
                    <Route path="queue" element={<EventQueue />} />
                </Route>
            </Routes>
        </CurrentUserProvider>,
        [`/host/events/${event.id}${queue ? '/queue' : ''}`],
    );
    await screen.findByRole('heading', { name: 'Money Cup' });
    return event;
};

beforeEach(() => {
    get.mockReset();
    patch.mockReset();
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe('The role someone manages an event in', () => {
    it('is uSync staff for anyone but its owner and its event admins', async () => {
        await openManagePage(staff);

        expect(await screen.findByText(ACTING_AS_STAFF)).toBeInTheDocument();
        expect(screen.queryByText(EVENT_ADMIN)).toBeNull();
    });

    it('is still uSync staff while their event admin invite is unanswered', async () => {
        await openManagePage({ ...staff, admins: [eventAdmin('Ace', 'pending')] });

        expect(await screen.findByText(ACTING_AS_STAFF)).toBeInTheDocument();
        expect(screen.queryByText(EVENT_ADMIN)).toBeNull();
    });

    it('is event admin for one of its event admins', async () => {
        await openManagePage(eventAdminAce);

        expect(await screen.findByText(EVENT_ADMIN)).toBeInTheDocument();
        expect(screen.queryByText(ACTING_AS_STAFF)).toBeNull();
    });

    it('is owner for its owner', async () => {
        await openManagePage(owner);

        expect(await screen.findByText(/report scores like you\. Only you can delete the event/)).toBeInTheDocument();
        expect(screen.queryByText(ACTING_AS_STAFF)).toBeNull();
        expect(screen.queryByText(EVENT_ADMIN)).toBeNull();
    });

    it.each([
        ['are still loading', () => new Promise(() => {})],
        ["couldn't be loaded", () => Promise.reject(apiError(500, 'Server error'))],
    ])("isn't guessed when their own profiles %s", async (_state, currentUser) => {
        await openManagePage(staff, { currentUser });

        await waitFor(() => expect(get).toHaveBeenCalledWith('/users/me', expect.anything()));
        expect(screen.queryByText(ACTING_AS_STAFF)).toBeNull();
        expect(screen.queryByText(EVENT_ADMIN)).toBeNull();
    });
});

describe("Reopening registration, which can take the prize from the host's wallet", () => {
    it("isn't offered to staff who can't change the host's money", async () => {
        await openManagePage({ ...staff, registrationOpen: false });

        expect(await screen.findByText('New sign-ups are paused.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Reopen registration' })).toBeNull();
    });

    it('leaves them closing it, which moves no money', async () => {
        const event = await openManagePage({ ...staff, registrationOpen: true });

        fireEvent.click(screen.getByRole('button', { name: 'Close registration' }));

        await waitFor(() => expect(patch).toHaveBeenCalledWith(`/brackets/${event.id}`, { registrationOpen: false }));
    });

    it.each([
        [
            'the owner',
            owner,
            "Opening sign-ups takes your $500.00 guaranteed prize from your wallet. It's held for the event and comes back if you cancel. Continue?",
        ],
        [
            'an event admin',
            eventAdminAce,
            "Opening sign-ups takes the host's $500.00 guaranteed prize from their wallet. It's held for the event and goes back if the event is cancelled. Continue?",
        ],
        [
            'staff with money access',
            staffWithMoneyAccess,
            "Opening sign-ups takes the host's $500.00 guaranteed prize from their wallet. It's held for the event and goes back if the event is cancelled. Continue?",
        ],
    ])('tells %s whose wallet pays', async (_who, role, question) => {
        const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
        await openManagePage({ ...role, registrationOpen: false, money: guaranteed });

        fireEvent.click(screen.getByRole('button', { name: 'Reopen registration' }));

        expect(confirm).toHaveBeenCalledWith(question);
        expect(patch).not.toHaveBeenCalled();
    });
});

describe("The host's guarantee and cut", () => {
    it.each([
        ['the owner', owner, '$500.00 guaranteed by you · 100%'],
        ['an event admin', eventAdminAce, '$500.00 guaranteed by the host · 100%'],
        ['staff', staff, '$500.00 guaranteed by the host · 100%'],
    ])('say who guarantees the prize to %s', async (_who, role, guarantee) => {
        await openManagePage({ ...role, money: guaranteed });
        expect(screen.getByText(guarantee, { selector: 'dd' })).toBeInTheDocument();
    });

    it.each([
        ['the owner', owner, "From entry fees, after uSync's 5% and your 10% cut · 100%"],
        ['an event admin', eventAdminAce, "From entry fees, after uSync's 5% and the host's 10% cut · 100%"],
        ['staff', staff, "From entry fees, after uSync's 5% and the host's 10% cut · 100%"],
    ])('say whose cut comes out of entry fees to %s', async (_who, role, cut) => {
        await openManagePage({ ...role, money: entryFunded });
        expect(screen.getByText(cut, { selector: 'dd' })).toBeInTheDocument();
    });

    it.each([
        ['the owner', owner, 'your'],
        ['an event admin', eventAdminAce, "the host's"],
        ['staff', staff, "the host's"],
    ])('say whose share is paid out to %s', async (_who, role, whose) => {
        await openManagePage({
            ...role,
            stage: 'paid_out',
            money: { ...entryFunded, paidOutAt: '2026-07-12T00:00:00Z' },
        });
        expect(screen.getByText(/have been paid out to wallets/)).toHaveTextContent(
            `Prizes and ${whose} share have been paid out to wallets.`,
        );
    });

    it.each([
        ['the owner', owner, 'your'],
        ['an event admin', eventAdminAce, "the host's"],
        ['staff', staff, "the host's"],
    ])('say whose share pays out next to %s', async (_who, role, whose) => {
        await openManagePage({
            ...role,
            stage: 'complete',
            money: { ...entryFunded, payoutDueAt: '2026-07-12T00:00:00Z' },
        });
        expect(screen.getByText(/share pay out/)).toHaveTextContent(`Prizes and ${whose} share pay out`);
    });
});

describe('Who closed an item in the Event Issue Queue', () => {
    const closed = (id: string, overrides: Partial<ApiSchema<'IssueOut'>>): ApiSchema<'IssueOut'> => ({
        id,
        type: 'dispute',
        label: 'Disputed score',
        data: {},
        matchId: 'r0m0',
        createdAt: '2026-07-10T23:00:00Z',
        status: 'dismissed',
        raisedBy: null,
        claimedBy: null,
        claimedAt: null,
        closedBy: null,
        closedAt: null,
        ...overrides,
    });

    it.each([
        ['staff, who dismissed it', { status: 'dismissed', closedBy: null }, 'Dismissed by uSync staff'],
        ['nobody, as its match was decided', { status: 'resolved', closedBy: null }, 'Resolved automatically'],
        ['an event admin who dismissed it', { status: 'dismissed', closedBy: 'Zyphr' }, 'Dismissed by Zyphr'],
        ['the owner who ruled on it', { status: 'resolved', closedBy: 'HostCo' }, 'Resolved by HostCo'],
    ])('is %s', async (_who, issue, text) => {
        await openManagePage(owner, { queue: { open: [], closed: [closed('issue-1', issue)] } });

        expect(await screen.findByText(text)).toBeInTheDocument();
    });
});
