import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { passRoutes } from 'routes/passRoutes';
import apiClient from 'services/apiClient';
import { renderPages } from 'test/renderPages';
import type { ApiSchema } from 'types/api';

// The pages import the components index, which pulls in the map library Jest can't load.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

// The only part of a LAN's information the pass page uses.
type Lan = Pick<ApiSchema<'LanInformationOut'>, 'stage'>;
type PassTier = ApiSchema<'EventPassesOut'>;

const PASSES = '/pass-orders/event/series%2Fbig-lan/passes';
const INFORMATION = '/events/lans/series%2Fbig-lan/information';
const LOAD_FAILED = 'Unable to load passes for this event right now.';

const spectator: PassTier = {
    id: 'tier-spec',
    tier_name: 'Spectator',
    price_cents: 2500,
    is_active: true,
    capacity: 100,
    sold_count: 90,
    requires_team: false,
    team_size: 1,
    form_fields: [],
    player_fields: [{ key: 'name', label: 'Name', type: 'text', required: true }],
};

const failure = (status: number) => Promise.reject({ response: { status } });

const openPassPage = (answers: Record<string, () => Promise<unknown>>) => {
    jest.mocked(apiClient.get).mockImplementation((path) => (answers[path] ?? (() => failure(404)))());
    return renderPages(
        <Routes>
            {passRoutes}
            <Route path="/lans/*" element={<h1>The Event Page</h1>} />
        </Routes>,
        ['/passes/series/big-lan'],
    );
};
const answer = (data: unknown) => () => Promise.resolve({ data });
const lanAt = (stage: Lan['stage']) => {
    const lan: Lan = { stage };
    return answer(lan);
};

describe('A pass page with nothing on sale', () => {
    it.each<[Lan['stage'], string]>([
        ['upcoming', "Passes aren't on sale right now."],
        ['underway', "This event has started, so passes aren't on sale."],
        ['complete', "This event is over, so passes aren't on sale."],
        ['cancelled', "This event was cancelled, so passes aren't on sale."],
    ])('says why when the LAN is %s, and links back to its Event Page', async (stage, reason) => {
        const view = openPassPage({ [PASSES]: answer([]), [INFORMATION]: lanAt(stage) });

        expect(await screen.findByText(reason)).toBeInTheDocument();
        expect(screen.queryByText(LOAD_FAILED)).toBeNull();
        fireEvent.click(screen.getByRole('link', { name: 'Back to event' }));
        expect(await screen.findByText('The Event Page')).toBeInTheDocument();
        expect(view.address()).toBe('/lans/series/big-lan');
    });

    it("says the load failed when it can't find out why", async () => {
        openPassPage({ [PASSES]: answer([]), [INFORMATION]: () => failure(500) });
        expect(await screen.findByText(LOAD_FAILED)).toBeInTheDocument();
        expect(screen.queryByText(/on sale/)).toBeNull();
    });
});

it("says the load failed when the passes don't load, whatever the LAN's stage", async () => {
    openPassPage({ [PASSES]: () => failure(500), [INFORMATION]: lanAt('complete') });
    expect(await screen.findByText(LOAD_FAILED)).toBeInTheDocument();
    expect(screen.queryByText(/on sale/)).toBeNull();
});

it('still sells spectator passes while the LAN is Underway', async () => {
    openPassPage({ [PASSES]: answer([spectator]), [INFORMATION]: lanAt('underway') });
    expect(await screen.findByRole('radio', { name: /Spectator.*10 passes remaining/ })).toBeEnabled();
    expect(await screen.findByRole('button', { name: 'Go to Payment' })).toBeEnabled();
    expect(screen.queryByText(/on sale/)).toBeNull();
});

it('shows a LAN with only sold-out passes as sold out, not as having nothing on sale', async () => {
    openPassPage({ [PASSES]: answer([{ ...spectator, sold_count: 100 }]), [INFORMATION]: lanAt('upcoming') });
    expect(await screen.findByRole('radio', { name: /Spectator.*Sold Out/ })).toBeDisabled();
    expect(await screen.findByRole('button', { name: 'Pass Unavailable' })).toBeDisabled();
    expect(screen.queryByText(/on sale/)).toBeNull();
});
