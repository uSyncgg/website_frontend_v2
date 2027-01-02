import { fireEvent, screen, within } from '@testing-library/react';
import apiClient from 'services/apiClient';
import { apiGetFrom } from 'test/bracketFixtures';
import { hostProfile } from 'test/fakeEventApi';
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

const claimTarget = (fields: Partial<ApiSchema<'ClaimTargetOut'>> = {}): ApiSchema<'ClaimTargetOut'> => ({
    event_id: EVENT_ID,
    name: 'Friday Cup',
    event_type: 'tournament',
    kind: 'tournament',
    owned: false,
    pending_claim: false,
    cancelled: false,
    last_refusal: null,
    ...fields,
});

const open = async (address: string, target = claimTarget()) => {
    get.mockImplementation(
        apiGetFrom({
            '/users/me': { verified: false, default_profile: hostProfile, profiles: [hostProfile] },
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
    expect(main().getByText(/We'll email you once it's reviewed, whether it's approved or not/)).toBeInTheDocument();
    expect(main().getByRole('link', { name: 'Back to the event' })).toHaveAttribute('href', '/tournaments/friday-cup');
    const [path, sent] = post.mock.calls[0];
    if (!(sent instanceof FormData)) throw new Error('the claim was not sent as a form');
    expect([path, sent.get('event_id'), sent.get('role')]).toEqual(['/host/event-claims', EVENT_ID, 'organizer']);
});

it.each<[string, ApiSchema<'ClaimTargetOut'>['kind'], string]>([
    ['League Parent', 'league_parent', 'league'],
    ['Wager platform', 'wager', 'wager'],
    ['Head-to-head platform', 'head-to-head', 'head-to-head'],
])("doesn't call a %s an event", async (label, kind, eventType) => {
    await open(CLAIM_PAGE, claimTarget({ kind, event_type: eventType }));

    expect(main().getByText(label)).toBeInTheDocument();
    expect(main().getByRole('heading', { level: 1, name: 'Claim this listing' })).toBeInTheDocument();
    expect(main().getByLabelText(/^Your role at this listing/)).toBeInTheDocument();
});

it('says so when the tournament has an owner', async () => {
    await open(CLAIM_PAGE, claimTarget({ owned: true }));
    expect(main().getByText(/already has an owner on uSync/)).toHaveTextContent('Friday Cup');
    expect(main().queryByRole('button', { name: 'Submit claim' })).toBeNull();
});

const lastRefusal = () => within(main().getByRole('region', { name: "Your last claim wasn't approved" }));

it("shows why the host's last claim was rejected above an empty form", async () => {
    await open(CLAIM_PAGE, claimTarget({ last_refusal: { status: 'rejected', reason: 'The picture is blurry.' } }));

    expect(lastRefusal().getByText('The picture is blurry.')).toBeInTheDocument();
    expect(main().getByLabelText(/How does this prove/)).toHaveValue('');
    expect(main().getByRole('button', { name: 'Submit claim' })).toBeEnabled();
});

it("shows a host whose claim lost to another's why, and that it has an owner", async () => {
    const reason = "Another host's claim was approved. If you think that's a mistake, contact us at contact@usync.gg.";
    await open(CLAIM_PAGE, claimTarget({ owned: true, last_refusal: { status: 'rejected', reason } }));

    expect(lastRefusal().getByText(reason)).toBeInTheDocument();
    expect(main().getByText(/already has an owner on uSync/)).toHaveTextContent('Friday Cup');
    expect(main().queryByRole('button', { name: 'Submit claim' })).toBeNull();
});

it('shows no form for an event that was cancelled, with or without an earlier claim', async () => {
    const reason = "This event was cancelled, so it can't be claimed.";
    await open(CLAIM_PAGE, claimTarget({ cancelled: true, last_refusal: { status: 'rejected', reason } }));

    expect(lastRefusal().getByText(reason)).toBeInTheDocument();
    expect(main().getByText(/was cancelled, so nobody can claim it/)).toHaveTextContent('Friday Cup');
    expect(main().queryByRole('button', { name: 'Submit claim' })).toBeNull();
});

it('says a rejected claim has no reason when it was reviewed before one was needed', async () => {
    await open(CLAIM_PAGE, claimTarget({ last_refusal: { status: 'rejected', reason: null } }));

    expect(lastRefusal().getByText(/No reason was recorded/)).toBeInTheDocument();
    expect(main().getByRole('button', { name: 'Submit claim' })).toBeEnabled();
});

it('shows why an approval was undone above an empty form, to file again', async () => {
    await open(CLAIM_PAGE, claimTarget({ last_refusal: { status: 'revoked', reason: "You don't run this event." } }));

    const undone = within(main().getByRole('region', { name: 'The approval of your last claim was undone' }));
    expect(undone.getByText("You don't run this event.")).toBeInTheDocument();
    expect(main().getByLabelText(/How does this prove/)).toHaveValue('');
    expect(main().getByRole('button', { name: 'Submit claim' })).toBeEnabled();
});
