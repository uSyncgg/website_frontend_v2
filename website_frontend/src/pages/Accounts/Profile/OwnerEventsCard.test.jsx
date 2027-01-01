import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { settle } from 'test/settle';
import { OwnerEventsCard } from './ProfileSections';
import apiClient from 'services/apiClient';
import { bracketSummary, page, apiGetFrom } from 'test/bracketFixtures';
import { ownListing } from 'test/ownListings';
import { profileEvent, profileEvents } from 'test/profileEvents';

// The components index pulls in the map library, which Jest can't load; the card's frame is all that's needed.
jest.mock('components', () => ({
    ProfileCard: ({ title, action, children }) => (
        <section>
            <h2>{title}</h2>
            {action}
            {children}
        </section>
    ),
}));
const own = { type: 'host', username: 'HostCo', public_id: 'hostpub', bracket_hosting: true };
const viewingAsHost = { profiles: [own], defaultProfile: own, switchProfile: jest.fn() };
let mockUser;
jest.mock('hooks', () => ({ useCurrentUser: () => mockUser }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const renderCard = (profile) =>
    render(
        <MemoryRouter>
            <OwnerEventsCard profile={profile} />
        </MemoryRouter>,
    );

describe('OwnerEventsCard', () => {
    beforeEach(() => {
        mockUser = viewingAsHost;
        apiClient.get.mockImplementation(
            apiGetFrom({
                '/brackets/entered': page([bracketSummary()]),
                '/brackets/hosting': page([
                    bracketSummary({
                        id: 'evt-cup',
                        name: 'Cup',
                        canManage: true,
                        isEventOwner: true,
                        viewerEntrantId: null,
                        viewerEntrantName: null,
                    }),
                ]),
            }),
        );
    });

    it("lists a player's entered events and links to the Entered tab", async () => {
        renderCard({ type: 'player', public_id: 'playpub' });
        expect(screen.getByText("Events you're entered in")).toBeInTheDocument();
        expect(await screen.findByText('uSync Friday Night 1v1s')).toBeInTheDocument();
        expect(screen.getByText(/Entered as Zyphr/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Event Dashboard' })).toHaveAttribute('href', '/dashboard?tab=entered');
    });

    it("lists a host's events with Manage links and links to the Hosting tab", async () => {
        renderCard({ type: 'host', public_id: 'hostpub' });
        expect(screen.getByText("Events you're hosting")).toBeInTheDocument();
        expect((await screen.findAllByRole('link', { name: 'Manage' }))[0]).toHaveAttribute(
            'href',
            expect.stringMatching(/^\/host\/events\//),
        );
        expect(screen.getByRole('link', { name: 'Event Dashboard' })).toHaveAttribute('href', '/dashboard?tab=hosting');
        expect(screen.getByRole('link', { name: '+ Add event' })).toHaveAttribute('href', '/host/events/new');
    });

    it('links to the event form from a host profile viewed as another one, which switches and says if it fails', async () => {
        mockUser = { ...mockUser, defaultProfile: { ...own, type: 'player', public_id: 'playpub' } };
        renderCard({ type: 'host', public_id: 'hostpub' });
        expect(screen.getByRole('link', { name: '+ Add event' })).toHaveAttribute('href', '/host/events/new');
        await settle();
    });

    it("doesn't offer + Add event on a venue profile, and still lists the events it runs", async () => {
        mockUser = { ...mockUser, profiles: [{ ...own, type: 'venue' }], defaultProfile: { ...own, type: 'venue' } };
        renderCard({ type: 'venue', public_id: 'hostpub' });
        expect(await screen.findByRole('link', { name: 'Manage' })).toBeInTheDocument();
        expect(screen.queryByText('+ Add event')).toBeNull();
    });

    it("doesn't offer + Add event on a player profile", async () => {
        renderCard({ type: 'player', public_id: 'playpub' });
        expect(screen.queryByText('+ Add event')).toBeNull();
        await settle();
    });

    describe('with League Parents and platforms', () => {
        const undated = { startsAt: null, endDate: null, timezone: null, stage: null };
        const parent = profileEvent({
            ...undated,
            id: 'parent',
            name: 'Halo Leagues',
            eventType: 'league_parent',
            path: '/halo-leagues',
        });
        const wager = profileEvent({
            ...undated,
            id: 'wager',
            name: 'Checkmate Gaming',
            eventType: 'wager',
            path: '/checkmate',
        });
        const haveOnProfile = (hosted, answer) =>
            apiClient.get.mockImplementation(
                apiGetFrom({
                    '/brackets/entered': page([]),
                    '/brackets/hosting': page(hosted),
                    '/events/listed': { events: [], nextCursor: null },
                    ...(answer && { '/events/by-host/hostpub': answer }),
                }),
            );
        const noEvents = () => screen.queryByText("You aren't running any events yet.");

        it('shows an owner with nothing else what visitors see of them, with nothing to manage', async () => {
            haveOnProfile([], profileEvents([parent, wager]));
            renderCard({ type: 'host', public_id: 'hostpub' });

            expect(
                (await screen.findAllByRole('link', { name: 'View page' })).map((link) => link.getAttribute('href')),
            ).toEqual(['/games/halo/leagues/halo-leagues', '/games/halo/wagers/checkmate']);
            expect(screen.getByText('Halo · League Parent')).toBeInTheDocument();
            expect(screen.getByText('Halo · Wager platform')).toBeInTheDocument();
            expect(screen.queryByRole('link', { name: /Manage|Edit/ })).toBeNull();
            expect(screen.queryByText(/No dates set/)).toBeNull();
            expect(noEvents()).toBeNull();
        });

        it('shows them after the events, which the public list has too, once each', async () => {
            const cup = bracketSummary({ id: 'evt-cup', name: 'Cup' });
            haveOnProfile([cup], profileEvents([parent, profileEvent({ bracketPublicId: 'evt-cup', name: 'Cup' })]));
            renderCard({ type: 'host', public_id: 'hostpub' });

            await screen.findByText('Halo Leagues');
            await settle();
            expect(screen.getAllByText(/^(Cup|Halo Leagues)$/).map((name) => name.textContent)).toEqual([
                'Cup',
                'Halo Leagues',
            ]);
        });

        it("doesn't say there are no events while these are loading", async () => {
            haveOnProfile([], null);
            const answerOthers = apiClient.get.getMockImplementation();
            apiClient.get.mockImplementation((path, ...rest) =>
                path === '/events/by-host/hostpub' ? new Promise(() => {}) : answerOthers(path, ...rest),
            );
            renderCard({ type: 'host', public_id: 'hostpub' });
            await settle();

            expect(noEvents()).toBeNull();
        });

        it('says there are no events when there are none of these either', async () => {
            haveOnProfile([], profileEvents([]));
            renderCard({ type: 'host', public_id: 'hostpub' });
            await settle();

            expect(noEvents()).toBeInTheDocument();
        });

        it("says so when they can't be loaded", async () => {
            haveOnProfile([], null);
            renderCard({ type: 'host', public_id: 'hostpub' });
            await settle();

            expect(
                screen.getByText("Your League Parents and platforms can't be loaded right now."),
            ).toBeInTheDocument();
            expect(noEvents()).toBeNull();
        });
    });

    describe('with listed events', () => {
        const cup = {
            id: 'listed-cup',
            name: 'Listed Cup',
            eventType: 'tournament',
            game: 'Call of Duty',
            startsAt: '2030-03-01T00:00:00Z',
            canEdit: true,
        };
        const haveListed = (...listed) =>
            apiClient.get.mockImplementation(
                apiGetFrom({
                    '/brackets/entered': page([]),
                    '/brackets/hosting': page([
                        bracketSummary({ id: 'evt-cup', name: 'Hosted Cup', startsAt: '2030-02-01T00:00:00Z' }),
                    ]),
                    '/events/listed': { events: listed, nextCursor: null },
                }),
            );

        it('lists them among the hosted ones, the latest start first, with Edit where they can be edited', async () => {
            haveListed(
                ownListing({ id: 'league', name: 'League', eventType: 'league', startsAt: null, timezone: null }),
                ownListing(cup),
                ownListing({ startsAt: '2030-01-05T09:00:00Z', canEdit: true }),
                ownListing({ id: 'old', name: 'Old LAN', path: '/old-lan', startsAt: '2030-01-04T09:00:00Z' }),
            );
            renderCard({ type: 'host', public_id: 'hostpub' });

            expect(
                (await screen.findAllByRole('link', { name: 'Edit' })).map((link) => link.getAttribute('href')),
            ).toEqual(['/host/listed/listed-cup/edit', '/host/listed/lan/edit']);
            expect(
                screen
                    .getAllByText(/^(League|Listed Cup|Hosted Cup|Island LAN|Old LAN)$/)
                    .map((name) => name.textContent),
            ).toEqual(['League', 'Listed Cup', 'Hosted Cup', 'Island LAN', 'Old LAN']);
            expect(screen.getByText('Call of Duty · Tournament · Upcoming')).toBeInTheDocument();
            expect(screen.getByText('No dates set · Listed')).toBeInTheDocument();
            expect(
                screen.getAllByRole('link', { name: 'View event' }).map((link) => link.getAttribute('href')),
            ).toEqual(['/games/halo/leagues/island-lan', '/lans/old-lan']);
        });

        it("doesn't list them on a venue or player profile", async () => {
            haveListed(ownListing(cup));
            renderCard({ type: 'venue', public_id: 'venuepub' });
            await settle();

            expect(screen.queryByText('Listed Cup')).toBeNull();
        });

        it("says so when they can't be loaded, and keeps the hosted ones", async () => {
            renderCard({ type: 'host', public_id: 'hostpub' });

            expect(await screen.findByText("We couldn't load your listed events.")).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Manage' })).toBeInTheDocument();
        });
    });
});
