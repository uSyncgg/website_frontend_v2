import { fireEvent, screen, within } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import { bracketSummary } from 'test/bracketFixtures';
import {
    apiError,
    deleteDraft,
    failNext,
    haveDraft,
    haveHostedEvents,
    hostProfile,
    offline,
    playerProfile,
    savedDraft,
    savesSent,
    signInAs,
} from 'test/fakeEventApi';
import { renderPages } from 'test/renderPages';
import { settle } from 'test/settle';
import { EVENT_FORM_PATH } from 'utils/eventFormUrl';
import { EVENT_DASHBOARD_PATH, HOSTING_DASHBOARD_PATH } from 'utils/hostEvents';
import { EventDashboard } from './EventDashboard';
import { EventFormPage } from './EventForm/EventFormPage';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

beforeEach(() => jest.useFakeTimers().setSystemTime(new Date('2027-01-20T12:00:00Z')));
afterEach(() => jest.useRealTimers());

const open = async (address: string) => {
    const view = renderPages(
        <CurrentUserProvider>
            <Link to={EVENT_FORM_PATH}>Start an event</Link>
            <Routes>
                <Route path={EVENT_DASHBOARD_PATH} element={<EventDashboard />} />
                <Route path={EVENT_FORM_PATH} element={<EventFormPage />} />
            </Routes>
        </CurrentUserProvider>,
        [address],
    );
    await settleAll();
    return view;
};
// The account, then the page's lists, then the page they send the host to.
const settleAll = async () => {
    for (let load = 0; load < 5; load += 1) await settle();
};
const openDashboard = () => open(HOSTING_DASHBOARD_PATH);
const click = async (role: 'button' | 'link', name: string) => {
    fireEvent.click(screen.getByRole(role, { name }));
    await settleAll();
};

const section = () => screen.getByRole('region', { name: 'Draft events' });
const querySection = () => screen.queryByRole('region', { name: 'Draft events' });
const cards = () => within(section()).getAllByRole('listitem');
const draftNames = () =>
    within(section())
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent);

const haveTwoDrafts = () => {
    haveDraft('draft-1', { name: 'Older Cup' }, '2027-01-05T12:00:00Z');
    haveDraft('draft-2', { name: 'Newer Cup' }, '2027-01-19T18:00:00Z');
};
const haveDrafts = (count: number) =>
    Array.from({ length: count }, (_, index) => haveDraft(`draft-${index + 1}`, { name: `Cup ${index + 1}` }));

describe('Draft events on the Event Dashboard', () => {
    it('lists them above the hosted events, newest edit first, with their last edit and days left', async () => {
        haveTwoDrafts();
        haveHostedEvents(bracketSummary({ name: 'Hosted Cup', isEventOwner: true }));
        await openDashboard();

        expect(draftNames()).toEqual(['Newer Cup', 'Older Cup']);
        const [newer, older] = cards();
        expect(newer).toHaveTextContent(/Last edited Tue, Jan 19/);
        expect(newer).toHaveTextContent('30 days left');
        expect(older).toHaveTextContent('15 days left');
        expect(section().compareDocumentPosition(screen.getByText('Hosted Cup'))).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });

    it.each([
        ['2026-12-22T12:00:00Z', '1 day left'],
        ['2026-12-21T18:00:00Z', 'Less than a day left'],
        ['2026-12-21T11:00:00Z', 'Less than a day left'],
    ])('counts the time left from the last edit: %s', async (lastEdit, timeLeft) => {
        haveDraft('draft-1', { name: 'Friday Cup' }, lastEdit);
        await openDashboard();
        expect(section()).toHaveTextContent(timeLeft);
    });

    it('resumes one in the event form with what was filled in', async () => {
        haveDraft('draft-1', { name: 'Friday Cup', hosting: 'listed', eventType: 'tournament' });
        const view = await openDashboard();
        await click('link', 'Resume Friday Cup');

        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1`);
        expect(screen.getByLabelText('Event name')).toHaveValue('Friday Cup');
        expect(screen.getByRole('radio', { name: /Listed on uSync/ })).toBeChecked();
        expect(screen.getByRole('radio', { name: /Tournament/ })).toBeChecked();
    });

    it('opens one with no name yet', async () => {
        haveDraft('draft-1', { hosting: 'listed' });
        const view = await openDashboard();
        await click('link', 'Untitled event');
        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1`);
    });

    it('asks before deleting one, then takes it off the list', async () => {
        haveTwoDrafts();
        await openDashboard();

        await click('button', 'Delete Newer Cup');
        expect(screen.getByRole('dialog')).toHaveTextContent('Newer Cup');
        await click('button', 'Keep it');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(savedDraft('draft-2')).toBeDefined();

        await click('button', 'Delete Newer Cup');
        await click('button', 'Delete draft event');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(savedDraft('draft-2')).toBeUndefined();
        expect(draftNames()).toEqual(['Older Cup']);
    });

    it('goes away with the last one', async () => {
        haveDrafts(1);
        await openDashboard();
        await click('button', 'Delete Cup 1');
        await click('button', 'Delete draft event');
        expect(querySection()).toBeNull();
    });

    it('takes one that was already deleted or published off the list', async () => {
        haveTwoDrafts();
        await openDashboard();
        deleteDraft('draft-2');
        await click('button', 'Delete Newer Cup');
        await click('button', 'Delete draft event');
        expect(draftNames()).toEqual(['Older Cup']);
    });

    it('says why one could not be deleted, and keeps it', async () => {
        haveDrafts(1);
        await openDashboard();
        failNext('delete', '/event-drafts/draft-1', apiError(500, 'Internal Server Error'));
        await click('button', 'Delete Cup 1');
        await click('button', 'Delete draft event');
        expect(screen.getByRole('alert')).toHaveTextContent('Internal Server Error');
        expect(draftNames()).toEqual(['Cup 1']);

        await click('button', 'Delete draft event');
        expect(querySection()).toBeNull();
    });

    it('shows them to a host with bracket hosting off', async () => {
        haveDrafts(1);
        signInAs({ profiles: [{ ...hostProfile, bracket_hosting: false }] });
        await openDashboard();
        expect(draftNames()).toEqual(['Cup 1']);
    });

    it.each([
        ['a player', playerProfile],
        ['a venue', { ...hostProfile, type: 'venue' as const }],
    ])('is not there for %s', async (_, profile) => {
        haveDrafts(1);
        signInAs({ profiles: [profile] });
        await openDashboard();
        expect(querySection()).toBeNull();
    });

    it('is not there without any', async () => {
        await openDashboard();
        expect(screen.getByText('No events yet')).toBeInTheDocument();
        expect(querySection()).toBeNull();
    });

    it('says when they could not be loaded, and still shows the rest of the tab', async () => {
        haveDrafts(1);
        haveHostedEvents(bracketSummary({ name: 'Hosted Cup', isEventOwner: true }));
        failNext('get', '/event-drafts', offline);
        await openDashboard();
        expect(within(section()).getByRole('alert')).toHaveTextContent("We couldn't load your Draft Events.");
        expect(screen.getByText('Hosted Cup')).toBeInTheDocument();

        await click('button', 'Try again');
        expect(draftNames()).toEqual(['Cup 1']);
    });
});

describe('starting an event with Draft Events saved', () => {
    it('offers to resume one', async () => {
        haveTwoDrafts();
        const view = await open(EVENT_FORM_PATH);
        expect(screen.getByLabelText('Event name')).toHaveValue('');

        const offer = screen.getByRole('region', { name: 'Finish a Draft Event instead?' });
        expect(
            within(offer)
                .getAllByRole('link')
                .map((link) => link.textContent),
        ).toEqual(['Newer Cup', 'Older Cup']);
        await click('link', 'Older Cup');

        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-1`);
        expect(screen.getByLabelText('Event name')).toHaveValue('Older Cup');
        expect(screen.queryByText('Finish a Draft Event instead?')).toBeNull();
    });

    it('stops offering once the new event is saved', async () => {
        haveDrafts(1);
        await open(EVENT_FORM_PATH);
        fireEvent.change(screen.getByLabelText('Event name'), { target: { value: 'Saturday Cup' } });
        await click('button', 'Next');
        expect(savesSent()).toHaveLength(1);
        expect(screen.queryByText('Finish a Draft Event instead?')).toBeNull();
    });

    it('offers nothing without any', async () => {
        await open(EVENT_FORM_PATH);
        expect(screen.getByLabelText('Event name')).toBeInTheDocument();
        expect(screen.queryByText('Finish a Draft Event instead?')).toBeNull();
    });

    it('sends a host with 10 to them, and says to publish or delete one', async () => {
        haveDrafts(10);
        const view = await open(EVENT_FORM_PATH);
        expect(view.address()).toBe(HOSTING_DASHBOARD_PATH);
        expect(cards()).toHaveLength(10);
        expect(within(section()).getByRole('status')).toHaveTextContent('Publish or delete one to start another');

        await click('button', 'Delete Cup 3');
        await click('button', 'Delete draft event');
        expect(within(section()).queryByRole('status')).toBeNull();
        await click('link', 'Start an event');
        expect(view.address()).toBe(EVENT_FORM_PATH);
        expect(screen.getByLabelText('Event name')).toBeInTheDocument();
    });

    it('still opens a Draft Event for a host with 10', async () => {
        haveDrafts(10);
        const view = await open(`${EVENT_FORM_PATH}?draft=draft-4`);
        expect(view.address()).toBe(`${EVENT_FORM_PATH}?draft=draft-4`);
        expect(screen.getByLabelText('Event name')).toHaveValue('Cup 4');
    });

    it('still starts an event when they could not be loaded, and says so', async () => {
        haveDrafts(1);
        failNext('get', '/event-drafts', offline);
        await open(EVENT_FORM_PATH);
        expect(screen.getByRole('alert')).toHaveTextContent("We couldn't load your Draft Events.");
        expect(screen.getByLabelText('Event name')).toBeInTheDocument();
    });
});
