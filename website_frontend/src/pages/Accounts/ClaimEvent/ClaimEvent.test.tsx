import { fireEvent, screen, within } from '@testing-library/react';
import apiClient from 'services/apiClient';
import { apiGetFrom } from 'test/bracketFixtures';
import { imageFile, setUpImageFiles } from 'test/imageFiles';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import { tournamentPage } from 'test/tournamentPage';
import type { ApiSchema } from 'types/api';
import { Site } from '../../../Site';

// Claiming a listed event, from the link on its Event Page to a filed claim.

jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

const get = jest.mocked(apiClient.get);
const post = jest.mocked(apiClient.post);
setUpImageFiles();

beforeEach(() => {
    get.mockReset();
    post.mockReset();
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

const EVENT_ID = '33333333-3333-4333-8333-333333333333';
const CLAIM_PAGE = `/claim-event/${EVENT_ID}`;

const host: ApiSchema<'OwnProfileSummary'> = {
    type: 'host',
    username: 'HostCo',
    public_id: 'hostpub',
    bracket_hosting: true,
};
const claimTarget = (fields: Partial<ApiSchema<'ClaimTargetOut'>> = {}): ApiSchema<'ClaimTargetOut'> => ({
    event_id: EVENT_ID,
    name: 'Friday Cup',
    event_type: 'tournament',
    owned: false,
    pending_claim: false,
    ...fields,
});

const open = async (address: string, target = claimTarget()) => {
    get.mockImplementation(
        apiGetFrom({
            '/users/me': { verified: false, default_profile: host, profiles: [host] },
            '/events/tournaments/friday-cup/information': tournamentPage({ has_owner: false, host: null }),
            [`/host/event-claims/events/${EVENT_ID}`]: target,
        }),
    );
    const view = renderPages(<Site />, [address]);
    await settleAll();
    return view;
};
const main = () => within(screen.getByRole('main'));
const pickProof = (name: string) => {
    const input = main().getByLabelText(/upload a picture/);
    // jsdom leaves a file input's value empty, which the form takes as no file picked.
    Object.defineProperty(input, 'value', { configurable: true, value: `C:\\fakepath\\${name}` });
    fireEvent.change(input, { target: { files: [imageFile(name)] } });
};

it("claims a tournament from its page's claim link", async () => {
    const view = await open('/tournaments/friday-cup');
    fireEvent.click(main().getByRole('link', { name: 'here' }));
    await settleAll();
    expect(view.address()).toBe(CLAIM_PAGE);
    expect(main().getByText('Tournament')).toBeInTheDocument();
    expect(main().getByRole('link', { name: 'Friday Cup' })).toHaveAttribute('href', '/tournaments/friday-cup');

    fireEvent.change(main().getByLabelText(/Your role/), { target: { value: 'organizer' } });
    pickProof('dashboard.png');
    fireEvent.change(main().getByLabelText(/How does this prove/), {
        target: { value: 'This is the organizer dashboard for our cup.' },
    });
    fireEvent.change(main().getByLabelText(/How should we contact you/), { target: { value: 'host@example.com' } });
    fireEvent.click(main().getByRole('checkbox'));
    post.mockResolvedValue({ data: {} });
    fireEvent.click(main().getByRole('button', { name: 'Submit claim' }));
    await settleAll();

    expect(main().getByRole('heading', { name: 'Claim submitted' })).toBeInTheDocument();
    expect(main().getByRole('link', { name: 'Back to the event' })).toHaveAttribute('href', '/tournaments/friday-cup');
    const [path, sent] = post.mock.calls[0];
    if (!(sent instanceof FormData)) throw new Error('the claim was not sent as a form');
    expect([path, sent.get('event_id'), sent.get('role')]).toEqual(['/host/event-claims', EVENT_ID, 'organizer']);
});

it('says so when the tournament has an owner', async () => {
    await open(CLAIM_PAGE, claimTarget({ owned: true }));
    expect(main().getByText(/already has an owner on uSync/)).toHaveTextContent('Friday Cup');
    expect(main().queryByRole('button', { name: 'Submit claim' })).toBeNull();
});
