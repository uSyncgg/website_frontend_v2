import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { PublicBracket } from './PublicBracket';
import apiClient from 'services/apiClient';
import { bracketEvent, bracketEntrant, builtMatch, apiGetFrom } from 'test/bracketFixtures';
import { findDetailTerms } from 'test/eventDetails';

const player = { type: 'player', username: 'Plays', public_id: 'playpub' };
const org = { type: 'org', username: 'Static Gaming', public_id: 'orgpub' };
let mockUser;
jest.mock('hooks', () => ({ useCurrentUser: () => mockUser, useAuth: () => ({ session: { access_token: 't' } }) }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn() } }));

const team = (public_id, name, owner, games = [{ key: 'call_of_duty', name: 'Call of Duty' }]) => ({
    public_id,
    name,
    games,
    my_role: 'owner',
    owner,
    members: [
        { public_id: `${public_id}-a`, username: `${name} Ace`, role: 'captain' },
        { public_id: `${public_id}-b`, username: `${name} Bee`, role: 'player' },
    ],
});
const event = bracketEvent({ id: 'evt-2s', teamSize: '2v2', entrants: [], viewerEntrantId: null });
const teams = [
    team('t-mine', 'My Duo', player),
    team('t-org', 'Static Duo', org),
    team('t-halo', 'Halo Duo', player, [{ key: 'halo', name: 'Halo' }]),
];

const open = async () => {
    render(
        <MemoryRouter initialEntries={['/brackets/evt-2s']}>
            <Routes>
                <Route path="/brackets/:eventId" element={<PublicBracket />} />
            </Routes>
        </MemoryRouter>,
    );
    fireEvent.click((await screen.findAllByRole('button', { name: 'Sign up' }))[0]);
    try {
        await screen.findByText(/My Duo/, {}, { timeout: 2000 });
    } catch {
        // Some tests have no teams to list.
    }
};

describe('PublicBracket sign-up', () => {
    beforeEach(() => apiClient.get.mockImplementation(apiGetFrom({ '/brackets/evt-2s': event, '/teams/me': teams })));

    it('has no "Sign up as" choice without an organization', async () => {
        mockUser = { defaultProfile: player, profiles: [player] };
        await open();
        expect(screen.queryByRole('radiogroup', { name: 'Sign up as' })).toBeNull();
        expect(await screen.findByText(/My Duo/)).toBeInTheDocument();
        expect(screen.getByText(/Static Duo/)).toBeInTheDocument();
    });

    it('lets an organization account sign up as a player or as the organization', async () => {
        mockUser = { defaultProfile: player, profiles: [player, org] };
        await open();
        const choice = screen.getByRole('radiogroup', { name: 'Sign up as' });
        expect(choice).toHaveTextContent('Player');
        expect(choice).toHaveTextContent('Organization (Static Gaming)');
        expect(await screen.findByText(/My Duo/)).toBeInTheDocument();
        expect(screen.queryByText(/Static Duo/)).toBeNull();
        fireEvent.click(screen.getByRole('radio', { name: /Organization/ }));
        expect(screen.getByText(/Static Duo/)).toBeInTheDocument();
        expect(screen.queryByText(/My Duo/)).toBeNull();
    });

    it("won't enter a team that doesn't play the game, and has the captain pick who plays", async () => {
        mockUser = { defaultProfile: player, profiles: [player] };
        await open();
        expect(await screen.findByText("Doesn't play Call of Duty")).toBeInTheDocument();
        fireEvent.click(screen.getByRole('radio', { name: /My Duo/ }));
        fireEvent.click(screen.getByRole('checkbox', { name: /My Duo Ace/ }));
        expect(screen.getByText('1 of 2 picked. Each player can only play once in this event.')).toBeInTheDocument();
        fireEvent.click(screen.getAllByRole('button', { name: 'Sign up' }).find((b) => b.type === 'submit'));
        expect(await screen.findByText(/Fill in: 2 players/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('checkbox', { name: /My Duo Bee/ }));
        expect(screen.getByText(/2 of 2 picked/)).toBeInTheDocument();
    });

    it("says when a team's roster is too small for the event", async () => {
        mockUser = { defaultProfile: player, profiles: [player] };
        const small = {
            ...team('t-solo', 'Lone Wolf', player),
            members: [{ public_id: 'lw-a', username: 'Wolf', role: 'captain' }],
        };
        apiClient.get.mockImplementation(apiGetFrom({ '/brackets/evt-2s': event, '/teams/me': [small] }));
        await open();
        expect(await screen.findByText('Not enough players on the roster (needs 2, has 1)')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /Lone Wolf/ })).toBeDisabled();
    });
});

describe('PublicBracket solo sign-up', () => {
    const solo = bracketEvent({ id: 'evt-2s', teamSize: '1v1', entrants: [], viewerEntrantId: null });

    it('enters a team and has the captain pick the one player who competes', async () => {
        mockUser = { defaultProfile: player, profiles: [player] };
        apiClient.get.mockImplementation(
            apiGetFrom({ '/brackets/evt-2s': solo, '/teams/me': [team('t-mine', 'My Duo', player)] }),
        );
        await open();
        fireEvent.click(await screen.findByRole('radio', { name: /My Duo/ }));
        expect(screen.getByText(/Pick who competes/)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('radio', { name: /My Duo Bee/ }));
        expect(screen.getByRole('radio', { name: /My Duo Bee/ })).toBeChecked();
    });
});

describe("A hosted event's public page", () => {
    it('shows its restrictions, entry, prize and team limits', async () => {
        mockUser = { defaultProfile: null, profiles: [] };
        apiClient.get.mockImplementation(
            apiGetFrom({
                '/brackets/evt-2s': bracketEvent({ ...event, restrictions: ['PC only'], minEntrants: 4 }),
            }),
        );
        render(
            <MemoryRouter initialEntries={['/brackets/evt-2s']}>
                <Routes>
                    <Route path="/brackets/:eventId" element={<PublicBracket />} />
                </Routes>
            </MemoryRouter>,
        );

        expect(await findDetailTerms()).toEqual(
            expect.arrayContaining(['Format', 'Starts', 'Restrictions', 'Entry', 'Prize', 'Spots', 'Minimum']),
        );
    });

    it("leaves uSync's and the host's cuts off an entry-funded event", async () => {
        mockUser = { defaultProfile: null, profiles: [] };
        const money = {
            prizeFunding: 'entry_funded',
            entryFeeCents: 500,
            hostCutBps: 1000,
            platformFeeBps: 500,
            payoutStructure: [7000, 3000],
        };
        apiClient.get.mockImplementation(
            apiGetFrom({ '/brackets/evt-2s': bracketEvent({ ...event, money, minEntrants: 4 }) }),
        );
        render(
            <MemoryRouter initialEntries={['/brackets/evt-2s']}>
                <Routes>
                    <Route path="/brackets/:eventId" element={<PublicBracket />} />
                </Routes>
            </MemoryRouter>,
        );

        const terms = await findDetailTerms();
        expect(terms).toEqual(expect.arrayContaining(['Entry', 'Prize', 'Payout', 'Spots', 'Minimum']));
        expect(terms).not.toContain('Fees');
    });
});

describe("A live event's page", () => {
    // jsdom has no ResizeObserver, which the bracket uses to size itself.
    beforeAll(() => {
        global.ResizeObserver = class {
            observe() {}
            disconnect() {}
        };
    });
    afterAll(() => delete global.ResizeObserver);

    const live = (canAct) =>
        bracketEvent({
            id: 'evt-live',
            stage: 'live',
            registrationOpen: false,
            entrants: [bracketEntrant('e1', 'Alpha'), bracketEntrant('e2', 'Bravo')],
            viewerEntrantId: 'e1',
            viewerCanAct: true,
            bracket: {
                status: 'published',
                format: 'single_elim',
                seeds: ['e1', 'e2'],
                built: {
                    rounds: [[builtMatch('r0m0', 0, 0, 'e1', 'e2')]],
                    champion: null,
                    placements: null,
                    progress: { done: 0, total: 1 },
                },
                matches: { r0m0: { state: 'ready', reportedBy: [], issues: [], canAct, canReport: canAct } },
            },
        });
    const openLive = async (event) => {
        mockUser = { defaultProfile: player, profiles: [player] };
        apiClient.get.mockImplementation(apiGetFrom({ '/brackets/evt-live': event, '/teams/me': [] }));
        render(
            <MemoryRouter initialEntries={['/brackets/evt-live']}>
                <Routes>
                    <Route path="/brackets/:eventId" element={<PublicBracket />} />
                </Routes>
            </MemoryRouter>,
        );
        await screen.findByRole('heading', { name: 'Your match' });
    };

    it('sends a picked player to their match to report', async () => {
        await openLive(live(true));
        expect(screen.getByRole('link', { name: 'Go to your match to report' })).toBeInTheDocument();
    });

    it("only offers a team's owner or captain who isn't picked a view of their match", async () => {
        await openLive(live(false));
        expect(screen.getByRole('link', { name: 'View your match' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Go to your match to report' })).toBeNull();
    });
});
