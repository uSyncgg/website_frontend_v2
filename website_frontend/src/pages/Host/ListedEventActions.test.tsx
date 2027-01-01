import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import apiClient from 'services/apiClient';
import { bracketSummary, page } from 'test/bracketFixtures';
import { ownListing } from 'test/ownListings';
import type { OwnListing } from 'test/ownListings';
import { settleAll } from 'test/settle';
import type { ApiResponse } from 'types/api';
import { EventDashboard } from './EventDashboard';

// Converting, cancelling and deleting listed events, and finding finished ones under Archived.

jest.mock('services/apiClient', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const get = jest.mocked(apiClient.get);
const post = jest.mocked(apiClient.post);
const remove = jest.mocked(apiClient.delete);

const profile: ApiResponse<'/users/me', 'get'>['profiles'][number] = {
    type: 'host',
    username: 'HostCo',
    public_id: 'hostpub',
    profile_picture: null,
    bracket_hosting: true,
};
const me: ApiResponse<'/users/me', 'get'> = { verified: false, default_profile: profile, profiles: [profile] };

const upcoming = ownListing({ id: 'cup', name: 'Friday Cup', canEdit: true, canConvert: true, canCancel: true });
const cancelled = ownListing({ id: 'off', name: 'Called Off LAN', stage: 'cancelled', canDelete: true });
const over = ownListing({ id: 'old', name: 'Old LAN', stage: 'complete', startsAt: '2029-03-01T09:00:00Z' });

const PAGE_SIZE = 2;
let listings: OwnListing[];
let listFails: boolean;
let hosted: ReturnType<typeof bracketSummary>[];

const refused = (status: number, detail: string) => ({ response: { status, data: { detail } } });

// As the API does: finished ones are the Completed and Cancelled, and the cursor is where the last page ended.
const listed = ({ only, cursor }: { only?: string; cursor?: string }) => {
    if (listFails) throw refused(503, 'Down');
    const isFinished = ({ stage }: OwnListing) => stage === 'complete' || stage === 'cancelled';
    const shown = listings.filter((event) => !only || isFinished(event) === (only === 'finished'));
    const start = Number(cursor ?? 0);
    const end = start + PAGE_SIZE;
    return { events: shown.slice(start, end), nextCursor: end < shown.length ? String(end) : null };
};

beforeEach(() => {
    listings = [];
    listFails = false;
    hosted = [];
    get.mockReset();
    post.mockReset();
    remove.mockReset();
    get.mockImplementation(async (path, config) => {
        if (path === '/users/me') return { data: me };
        if (path === '/brackets/hosting') return { data: page(hosted) };
        if (path === '/brackets/entered') return { data: page([]) };
        if (path === '/event-drafts') return { data: [] };
        if (path === '/events/listed') return { data: listed(config?.params) };
        throw refused(404, 'Not found.');
    });
});

const open = async (tab: 'hosting' | 'archived') => {
    render(
        <MemoryRouter initialEntries={[`/dashboard?tab=${tab}`]}>
            <CurrentUserProvider>
                <Routes>
                    <Route path="/dashboard" element={<EventDashboard />} />
                </Routes>
            </CurrentUserProvider>
        </MemoryRouter>,
    );
    await settleAll();
};
const press = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name }));
    await settleAll();
};
const eventNames = () =>
    screen
        .getAllByRole('heading')
        .map(({ textContent }) => textContent)
        .filter((text) => listings.some(({ name }) => name === text) || hosted.some(({ name }) => name === text));

describe('converting to hosted', () => {
    const convertLink = () => screen.queryByRole('link', { name: 'Convert Friday Cup to Hosted' });

    test('leads to the form when the API allows it', async () => {
        listings = [upcoming];
        await open('hosting');

        expect(convertLink()).toHaveAttribute('href', '/host/listed/cup/convert');
    });

    test("isn't offered when the API doesn't, which gives its reason where the owner could expect it", async () => {
        const reason = "LANs with passes on uSync can't be converted to hosted yet.";
        listings = [{ ...upcoming, canConvert: false, cantConvertReason: reason }];
        await open('hosting');

        expect(convertLink()).toBeNull();
        expect(screen.getByText(reason)).toBeInTheDocument();
    });

    test('is hidden for any other event', async () => {
        listings = [{ ...upcoming, canConvert: false }];
        await open('hosting');

        expect(screen.getByRole('heading', { name: 'Friday Cup' })).toBeInTheDocument();
        expect(convertLink()).toBeNull();
        expect(screen.queryByText(/convert/i)).toBeNull();
    });
});

describe('cancelling', () => {
    const nowCancelled = async () => {
        listings = [{ ...upcoming, stage: 'cancelled', canCancel: false, canDelete: true }];
        return { data: { id: 'cup', cancelledAt: '2029-12-01T12:00:00Z' } };
    };

    test('is confirmed first, then moves the event to Archived', async () => {
        listings = [upcoming];
        post.mockImplementation(nowCancelled);
        await open('hosting');

        await press('Cancel Friday Cup');
        const dialog = screen.getByRole('dialog', { name: 'Cancel this event?' });
        expect(dialog).toHaveTextContent("Friday Cup will show as cancelled. You can't undo this.");
        expect(dialog).not.toHaveTextContent('refund');
        expect(post).not.toHaveBeenCalled();
        await press('Cancel event');

        expect(post.mock.calls).toEqual([['/events/cup/cancel']]);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.queryByRole('heading', { name: 'Friday Cup' })).toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent("Friday Cup was cancelled. It's under Archived now.");
        expect(screen.getByRole('status')).toHaveFocus();

        await press('Archived');
        expect(screen.getByRole('heading', { name: 'Friday Cup' })).toBeInTheDocument();
    });

    test('can be called off', async () => {
        listings = [upcoming];
        await open('hosting');

        await press('Cancel Friday Cup');
        await press('Keep it');

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(post).not.toHaveBeenCalled();
    });

    test.each([
        [1, '1 pass sold. uSync staff will refund it.'],
        [12, '12 passes sold. uSync staff will refund them.'],
    ])('with %i paid passes says uSync staff refund buyers', async (paidPasses, text) => {
        listings = [{ ...upcoming, paidPasses }];
        await open('hosting');

        await press('Cancel Friday Cup');

        expect(screen.getByRole('dialog')).toHaveTextContent(text);
    });

    test('shows why it was refused, and what the event allows now', async () => {
        const reason = 'This event has started, so only uSync can cancel it. Contact uSync support.';
        listings = [upcoming];
        post.mockImplementation(async () => {
            listings = [{ ...upcoming, stage: 'underway', canCancel: false }];
            throw refused(409, reason);
        });
        await open('hosting');

        await press('Cancel Friday Cup');
        await press('Cancel event');

        expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(reason);
        await press('Keep it');
        expect(screen.getByRole('heading', { name: 'Friday Cup' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Cancel Friday Cup' })).toBeNull();
    });

    test("doesn't keep offering it when the list can't be reloaded", async () => {
        listings = [upcoming];
        post.mockImplementation(async () => {
            const answer = await nowCancelled();
            listFails = true;
            return answer;
        });
        await open('hosting');

        await press('Cancel Friday Cup');
        await press('Cancel event');

        expect(screen.getByRole('status')).toHaveTextContent('Friday Cup was cancelled.');
        expect(screen.getByRole('alert')).toHaveTextContent("We couldn't load your listed events.");
        expect(screen.queryByRole('button', { name: 'Cancel Friday Cup' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });
});

test('Hosting has only current events, and offers only what each allows', async () => {
    listings = [upcoming, over, cancelled, ownListing({ name: 'Running LAN', stage: 'underway' })];

    await open('hosting');

    expect(eventNames()).toEqual(['Friday Cup', 'Running LAN']);
    expect(screen.getByRole('button', { name: 'Cancel Friday Cup' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete Friday Cup' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancel Running LAN' })).toBeNull();
});

describe('Archived', () => {
    const hostedCup = bracketSummary({
        name: 'Hosted Cup',
        stage: 'complete',
        startsAt: '2029-06-01T19:00:00Z',
        isEventOwner: true,
    });

    test('has finished listed events among the others by date, and can show only those', async () => {
        const undated = ownListing({ ...cancelled, id: 'league', name: 'No Dates League', startsAt: null });
        listings = [undated, over, upcoming];
        hosted = [hostedCup];
        await open('archived');

        expect(eventNames()).toEqual(['No Dates League', 'Hosted Cup', 'Old LAN']);
        fireEvent.change(screen.getByLabelText('Sort'), { target: { value: 'oldest' } });
        expect(eventNames()).toEqual(['Old LAN', 'Hosted Cup', 'No Dates League']);

        fireEvent.click(screen.getByRole('radio', { name: 'Listed' }));
        expect(eventNames()).toEqual(['Old LAN', 'No Dates League']);
        fireEvent.click(screen.getByRole('radio', { name: 'Hosted' }));
        expect(eventNames()).toEqual(['Hosted Cup']);
    });

    test('says whether each was completed or cancelled', async () => {
        listings = [cancelled, over];
        await open('archived');

        expect(screen.getByText('Cancelled')).toBeInTheDocument();
        expect(screen.getByText('Complete')).toBeInTheDocument();
    });

    test("doesn't say there are no finished events when the only ones are listed", async () => {
        listings = [over];
        await open('archived');

        expect(screen.getByRole('heading', { name: 'Old LAN' })).toBeInTheDocument();
        expect(screen.queryByText(/No finished events/)).toBeNull();
    });

    test('says when there are none', async () => {
        await open('archived');

        expect(screen.getByRole('heading', { name: 'No finished events yet' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('radio', { name: 'Listed' }));
        expect(screen.getByRole('heading', { name: 'No finished events you listed yet' })).toBeInTheDocument();
    });

    test('loads more of them', async () => {
        listings = [cancelled, over, ownListing({ ...over, id: 'older', name: 'Older LAN' })];
        await open('archived');
        expect(screen.queryByRole('heading', { name: 'Older LAN' })).toBeNull();

        await press('Load more');

        expect(screen.getByRole('heading', { name: 'Older LAN' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
    });

    test("says when they couldn't be loaded, not that there are none, and can try again", async () => {
        listings = [over];
        listFails = true;
        await open('archived');
        expect(screen.getByRole('alert')).toHaveTextContent("We couldn't load your listed events.");
        expect(screen.queryByText(/No finished events/)).toBeNull();

        listFails = false;
        await press('Try again');

        expect(screen.getByRole('heading', { name: 'Old LAN' })).toBeInTheDocument();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    test('deletes a cancelled event once confirmed', async () => {
        listings = [cancelled, over];
        remove.mockImplementation(async () => {
            listings = [over];
            return { data: '' };
        });
        await open('archived');
        expect(screen.queryByRole('button', { name: 'Delete Old LAN' })).toBeNull();

        await press('Delete Called Off LAN');
        expect(screen.getByRole('dialog', { name: 'Delete this event?' })).toHaveTextContent(
            "Called Off LAN and its page will be deleted. You can't undo this.",
        );
        expect(remove).not.toHaveBeenCalled();
        await press('Delete event');

        expect(remove.mock.calls).toEqual([['/events/off']]);
        expect(eventNames()).toEqual(['Old LAN']);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent('Called Off LAN was deleted.');
    });

    test('shows why a delete was refused', async () => {
        const reason = "Money has been paid into this event, so it can't be deleted. Refunding it doesn't change that.";
        listings = [cancelled];
        remove.mockRejectedValue(refused(409, reason));
        await open('archived');

        await press('Delete Called Off LAN');
        await press('Delete event');

        expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(reason);
    });
});
