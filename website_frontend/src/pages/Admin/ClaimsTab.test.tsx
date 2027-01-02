import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import apiClient from 'services/apiClient';
import type {
    ClaimedDivision,
    ClaimsOnListing,
    ClaimToReview,
    ClaimToUndo,
    ListingToTakeBack,
} from 'services/claimReview';
import { apiError } from 'test/fakeEventApi';
import { renderPages } from 'test/renderPages';
import type { ApiSchema } from 'types/api';
import { AdminAnalytics } from './AdminAnalytics';

// The 'components' barrel pulls in LanMap, which Jest can't load.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));
jest.mock('services/supabaseClient', () => ({ supabase: {} }));
jest.mock('services/apiClient', () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));

const get = jest.mocked(apiClient.get);
const post = jest.mocked(apiClient.post);

const claimOf = (host: string, changes: Partial<ClaimToReview> = {}): ClaimToReview => ({
    id: `claim-${host}`,
    status: 'pending',
    accountEmail: `${host}@example.com`,
    hostProfile: { type: 'host', username: host, public_id: `id-${host}`, profile_picture: null },
    role: 'organizer',
    contactMethod: 'discord',
    contact: `${host}#1`,
    description: 'I run this LAN every year.',
    hasProof: true,
    createdAt: '2027-01-02T15:00:00Z',
    reviewedAt: null,
    staffNote: null,
    reasonForHost: null,
    cantApproveReason: null,
    cantRejectReason: null,
    cantUndoReason: null,
    leftToUndo: changes.status === 'approved' ? 'approval' : null,
    losesBadge: false,
    losesHeaderImage: false,
    divisions: [],
    ...changes,
});

const fragFest: ClaimsOnListing['listing'] = {
    eventId: 'e1',
    name: 'Frag Fest',
    kind: 'lan',
    path: '/lans/frag-fest',
    verified: true,
};
const cashMatches: ClaimsOnListing['listing'] = {
    eventId: 'e2',
    name: 'Cash Matches',
    kind: 'wager',
    path: '/games/halo/wagers/cash-matches',
    verified: false,
};

type Page = ApiSchema<'ClaimsToReviewOut'>;
const pageOf = (listings: ClaimsOnListing[], nextCursor: string | null = null): Page => ({ listings, nextCursor });

let waiting: Page;
let reviewed: Page;
let proof: () => Promise<unknown>;
let toUndo: () => Promise<unknown>;

beforeEach(() => {
    waiting = pageOf([]);
    reviewed = pageOf([]);
    proof = () => Promise.reject(new Error('unexpected proof'));
    toUndo = () => Promise.reject(new Error('unexpected undo'));
    get.mockReset();
    post.mockReset();
    get.mockImplementation((path, options) => {
        if (path.endsWith('/proof')) return proof();
        if (path.endsWith('/undo')) return toUndo();
        if (path !== '/admin/event-claims') return Promise.reject(new Error(`unexpected ${path}`));
        return Promise.resolve({ data: options?.params.list === 'waiting' ? waiting : reviewed });
    });
});

const openTab = async (address = '/admin/analytics?tab=claims') => {
    renderPages(
        <Routes>
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
        </Routes>,
        [address],
    );
    await waitFor(() => expect(screen.queryByText('Loading claims…')).not.toBeInTheDocument());
};

const section = (name: string) => within(screen.getByRole('region', { name }));
const claimBy = (host: string) => within(screen.getByRole('listitem', { name: `Claim by ${host}` }));
const approveButton = (host: string) => claimBy(host).getByRole('button', { name: /^Approve/ });
const click = (button: HTMLElement) => act(async () => void fireEvent.click(button));

test('the claims waiting on one listing are shown together, with all there is to judge them by', async () => {
    waiting = pageOf([
        { listing: fragFest, claims: [claimOf('ace'), claimOf('bo', { role: 'owner', contactMethod: 'twitter' })] },
        { listing: cashMatches, claims: [claimOf('cy')] },
    ]);

    await openTab();

    const listing = within(screen.getByRole('article', { name: 'Frag Fest' }));
    expect(listing.getByRole('link', { name: 'Frag Fest' })).toHaveAttribute('href', '/lans/frag-fest');
    expect(listing.getByText('LAN · Verified · 2 claims to compare')).toBeInTheDocument();
    expect(listing.getAllByRole('listitem')).toHaveLength(2);
    expect(claimBy('ace').getByRole('link', { name: 'ace' })).toHaveAttribute('href', '/profile/id-ace/ace');
    for (const text of ['ace@example.com', 'Tournament organizer', 'ace#1 (Discord)', 'I run this LAN every year.']) {
        expect(claimBy('ace').getByText(text)).toBeInTheDocument();
    }
    expect(claimBy('bo').getByText('bo#1 (X / Twitter)')).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Cash Matches' })).toHaveTextContent('Wager platform');
});

test('approving sends the staff note, then shows the claim under Reviewed', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    post.mockImplementation(async () => {
        waiting = pageOf([]);
        reviewed = pageOf([
            {
                listing: fragFest,
                claims: [
                    claimOf('ace', { status: 'approved', reviewedAt: '2027-01-03T15:00:00Z', staffNote: 'Known host' }),
                ],
            },
        ]);
    });
    await openTab();

    fireEvent.change(claimBy('ace').getByLabelText('Note (optional, only uSync staff see it)'), {
        target: { value: ' Known host ' },
    });
    await click(approveButton('ace'));

    expect(post.mock.calls).toEqual([['/admin/event-claims/claim-ace/approve', { staffNote: 'Known host' }]]);
    expect(screen.getByRole('status')).toHaveTextContent('ace now owns Frag Fest.');
    expect(screen.getByRole('status')).toHaveFocus();
    expect(section('Waiting for a review').getByText('No claims are waiting.')).toBeInTheDocument();
    const done = section('Reviewed').getByRole('listitem', { name: 'Claim by ace' });
    expect(done).toHaveTextContent('Approved');
    expect(done).toHaveTextContent('Staff note: Known host');
    expect(within(done).queryByRole('button', { name: /^Approve/ })).not.toBeInTheDocument();
});

test('an approval without a note sends none', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    post.mockResolvedValue({});
    await openTab();

    await click(approveButton('ace'));

    expect(post.mock.calls[0][1]).toEqual({ staffNote: null });
});

test.each([
    [
        'its badge',
        { losesBadge: true },
        "Before you approve: this host isn't verified, so Frag Fest will lose its Verified badge.",
    ],
    [
        'its badge and header',
        { losesBadge: true, losesHeaderImage: true },
        "Before you approve: this host isn't verified, so Frag Fest will lose its Verified badge and its own Header Image.",
    ],
])('warns that the listing will lose %s, without stopping it', async (_what, losses, warning) => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace', losses), claimOf('bo')] }]);

    await openTab();

    expect(screen.getByRole('listitem', { name: 'Claim by ace' })).toHaveTextContent(warning);
    expect(approveButton('ace')).toBeEnabled();
    expect(screen.getByRole('listitem', { name: 'Claim by bo' })).not.toHaveTextContent('Before you approve');
});

test("a claim that can't be approved says why", async () => {
    const reason = 'The claimant has deleted their host profile. You can approve this once they make a new one.';
    waiting = pageOf([
        { listing: fragFest, claims: [claimOf('ace', { hostProfile: null, cantApproveReason: reason })] },
    ]);

    await openTab();

    const button = approveButton('ace@example.com');
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(reason);
    expect(screen.getByText('Deleted')).toBeInTheDocument();
});

test('a claim someone else just reviewed says so, and the lists reload', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    post.mockImplementation(() => {
        waiting = pageOf([]);
        return Promise.reject(apiError(409, 'This claim has already been reviewed.'));
    });
    await openTab();

    await click(approveButton('ace'));

    expect(screen.getByRole('alert')).toHaveTextContent(
        "ace's claim for Frag Fest wasn't approved: This claim has already been reviewed.",
    );
    expect(screen.getByText('No claims are waiting.')).toBeInTheDocument();
});

test('an approval that got no answer keeps the claim and its note', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    post.mockRejectedValue(new Error('Network Error'));
    await openTab();
    const note = claimBy('ace').getByLabelText(/^Note/);
    fireEvent.change(note, { target: { value: 'Known host' } });

    await click(approveButton('ace'));

    expect(claimBy('ace').getByRole('alert')).toHaveTextContent('Reload the page to check whether it was approved.');
    expect(note).toHaveValue('Known host');
    expect(approveButton('ace')).toBeEnabled();
});

const REASON_LABEL = 'Reason for rejecting (the host will see it)';
const rejectButton = (host: string) => claimBy(host).getByRole('button', { name: /^Reject/ });
const giveReason = (host: string, reason: string) =>
    fireEvent.change(claimBy(host).getByLabelText(REASON_LABEL), { target: { value: reason } });

test('rejecting sends the reason for the host, then shows the claim under Reviewed', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace'), claimOf('bo')] }]);
    post.mockImplementation(async () => {
        waiting = pageOf([{ listing: fragFest, claims: [claimOf('bo')] }]);
        reviewed = pageOf([
            {
                listing: fragFest,
                claims: [claimOf('ace', { status: 'rejected', reasonForHost: 'The picture is blurry.' })],
            },
        ]);
    });
    await openTab();

    // A note only staff see is never sent with it.
    fireEvent.change(claimBy('ace').getByLabelText(/^Note/), { target: { value: 'Seems shady' } });
    giveReason('ace', ' The picture is blurry. ');
    await click(rejectButton('ace'));

    expect(post.mock.calls).toEqual([
        ['/admin/event-claims/claim-ace/reject', { reasonForHost: 'The picture is blurry.' }],
    ]);
    expect(screen.getByRole('status')).toHaveTextContent("ace's claim for Frag Fest was rejected.");
    expect(screen.getByRole('status')).toHaveFocus();
    const done = section('Reviewed').getByRole('listitem', { name: 'Claim by ace' });
    expect(done).toHaveTextContent('Reason the host was given: The picture is blurry.');
    expect(within(done).queryByRole('button', { name: /^Reject/ })).not.toBeInTheDocument();
    expect(rejectButton('bo')).toBeEnabled();
});

test('rejecting without a reason asks for one', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    await openTab();

    giveReason('ace', '   ');
    await click(rejectButton('ace'));

    expect(post).not.toHaveBeenCalled();
    const reason = claimBy('ace').getByLabelText(REASON_LABEL);
    expect(reason).toHaveFocus();
    expect(reason).toBeInvalid();
    expect(reason).toHaveAccessibleDescription('Tell the host why, so they know what to fix.');
});

test("a claim that can't be approved can still be rejected", async () => {
    const reason = 'This listing already has an owner on uSync.';
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace', { cantApproveReason: reason })] }]);

    await openTab();

    expect(approveButton('ace')).toBeDisabled();
    expect(rejectButton('ace')).toBeEnabled();
});

test("staff can't reject their own claim either, and are told why once", async () => {
    const reason = 'This is your own claim. Ask another staff member to review it.';
    waiting = pageOf([
        { listing: fragFest, claims: [claimOf('ace', { cantApproveReason: reason, cantRejectReason: reason })] },
    ]);

    await openTab();

    expect(rejectButton('ace')).toBeDisabled();
    expect(rejectButton('ace')).toHaveAccessibleDescription(reason);
    expect(claimBy('ace').queryByLabelText(REASON_LABEL)).not.toBeInTheDocument();
    expect(claimBy('ace').getByText(reason)).toBeInTheDocument();
});

test('a claim someone else reviewed before it was rejected says so', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    post.mockImplementation(() => {
        waiting = pageOf([]);
        return Promise.reject(apiError(409, 'This claim has already been reviewed.'));
    });
    await openTab();

    giveReason('ace', 'The picture is blurry.');
    await click(rejectButton('ace'));

    expect(screen.getByRole('alert')).toHaveTextContent(
        "ace's claim for Frag Fest wasn't rejected: This claim has already been reviewed.",
    );
    expect(screen.getByText('No claims are waiting.')).toBeInTheDocument();
});

test('a rejection that got no answer keeps the claim and its reason', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    post.mockRejectedValue(new Error('Network Error'));
    await openTab();

    giveReason('ace', 'The picture is blurry.');
    await click(rejectButton('ace'));

    expect(claimBy('ace').getByRole('alert')).toHaveTextContent('Reload the page to check whether it was rejected.');
    expect(claimBy('ace').getByLabelText(REASON_LABEL)).toHaveValue('The picture is blurry.');
    expect(rejectButton('ace')).toBeEnabled();
});

test('the proof picture is only fetched when asked for', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    proof = () => Promise.resolve({ data: { url: 'https://storage.example.com/signed?token=1' } });
    await openTab();
    expect(get.mock.calls.filter(([path]) => path.endsWith('/proof'))).toEqual([]);

    await click(claimBy('ace').getByRole('button', { name: "Show ace's proof picture" }));

    expect(claimBy('ace').getByRole('img', { name: 'Proof from ace' })).toHaveAttribute(
        'src',
        'https://storage.example.com/signed?token=1',
    );
    expect(get.mock.calls.map(([path]) => path)).toContain('/admin/event-claims/claim-ace/proof');
});

test("a proof picture that can't be opened says so, and can be tried again", async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]);
    proof = () => Promise.reject(apiError(502, 'Could not open the proof picture. Try again.'));
    await openTab();

    await click(claimBy('ace').getByRole('button', { name: "Show ace's proof picture" }));

    expect(claimBy('ace').getByRole('alert')).toHaveTextContent('Could not open the proof picture. Try again.');
    expect(claimBy('ace').getByRole('button', { name: "Show ace's proof picture" })).toBeEnabled();
});

test('a reviewed claim shows its outcome, the reason its host was given, and that its picture is gone', async () => {
    reviewed = pageOf([
        {
            listing: fragFest,
            claims: [
                claimOf('bo', {
                    status: 'rejected',
                    reviewedAt: '2027-01-03T15:00:00Z',
                    reasonForHost: "Another host's claim was approved.",
                    hasProof: false,
                }),
            ],
        },
    ]);

    await openTab();

    const claim = section('Reviewed').getByRole('listitem', { name: 'Claim by bo' });
    expect(claim).toHaveTextContent('Rejected');
    expect(claim).toHaveTextContent("Reason the host was given: Another host's claim was approved.");
    expect(claim).toHaveTextContent('The proof picture was deleted.');
});

test('more waiting claims load from where the page ended', async () => {
    waiting = pageOf([{ listing: fragFest, claims: [claimOf('ace')] }], 'next');
    await openTab();
    waiting = pageOf([{ listing: cashMatches, claims: [claimOf('cy')] }]);

    await click(screen.getByRole('button', { name: 'Show more: Waiting for a review' }));

    expect(get).toHaveBeenLastCalledWith('/admin/event-claims', { params: { list: 'waiting', cursor: 'next' } });
    expect(screen.getAllByRole('article').map((each) => each.getAttribute('aria-label'))).toEqual([
        'Frag Fest',
        'Cash Matches',
    ]);
    expect(screen.queryByRole('button', { name: /^Show more/ })).not.toBeInTheDocument();
});

test("claims that can't be loaded can be tried again", async () => {
    get.mockRejectedValue(new Error('Network Error'));
    await openTab();

    expect(section('Waiting for a review').getByRole('alert')).toHaveTextContent(
        "The claims can't be loaded right now.",
    );
    get.mockResolvedValue({ data: pageOf([{ listing: fragFest, claims: [claimOf('ace')] }]) });
    await click(section('Waiting for a review').getByRole('button', { name: 'Try again: Waiting for a review' }));

    expect(section('Waiting for a review').getByRole('listitem', { name: 'Claim by ace' })).toBeInTheDocument();
});

// ---- a League Parent and its divisions ----

const scholars: ClaimsOnListing['listing'] = {
    eventId: 'p1',
    name: 'Scholars League',
    kind: 'league_parent',
    path: '/games/halo/leagues/scholars-league',
    verified: false,
};
const divisionOf = (name: string, changes: Partial<ClaimedDivision> = {}): ClaimedDivision => ({
    listing: {
        eventId: `id-${name}`,
        name,
        kind: 'league',
        path: `/games/halo/leagues/${name.toLowerCase()}`,
        verified: false,
    },
    hasOwner: false,
    claimedByOthers: false,
    losesBadge: false,
    losesHeaderImage: false,
    ...changes,
});
const scholarsClaim = (...divisions: ClaimedDivision[]) =>
    pageOf([{ listing: scholars, claims: [claimOf('ace', { divisions })] }]);
const tick = (division: string) => claimBy('ace').getByRole('checkbox', { name: division });

test('the divisions without an owner come ticked, and those left out are sent as such', async () => {
    waiting = scholarsClaim(divisionOf('Gold'), divisionOf('Silver'), divisionOf('Bronze', { hasOwner: true }));
    post.mockResolvedValue({});
    await openTab();

    expect(claimBy('ace').getByRole('group', { name: 'Divisions this host gets too' })).toBeInTheDocument();
    expect(tick('Gold')).toBeChecked();
    expect(tick('Silver')).toBeChecked();
    expect(claimBy('ace').queryByRole('checkbox', { name: 'Bronze' })).not.toBeInTheDocument();
    expect(claimBy('ace').getByText('Already owned, and staying with their owner: Bronze.')).toBeInTheDocument();

    fireEvent.click(tick('Silver'));
    await click(approveButton('ace'));

    expect(post.mock.calls).toEqual([
        [
            '/admin/event-claims/claim-ace/approve',
            { staffNote: null, divisions: { included: ['id-Gold'], leftOut: ['id-Silver'] } },
        ],
    ]);
});

test('a division another host is claiming is flagged, with a link to their claim', async () => {
    waiting = scholarsClaim(divisionOf('Gold', { claimedByOthers: true }), divisionOf('Silver'));
    await openTab();

    expect(tick('Gold')).toHaveAccessibleDescription(
        'Another host has a claim waiting on this one, which will be rejected. See the claims on Gold',
    );
    expect(tick('Silver')).not.toHaveAccessibleDescription();
    const link = claimBy('ace').getByRole('link', { name: 'See the claims on Gold' });
    expect(link).toHaveAttribute('href', '/admin/analytics?tab=claims&listing=id-Gold');

    fireEvent.click(tick('Gold'));

    expect(tick('Gold')).toHaveAccessibleDescription(
        'Another host has a claim waiting on this one. See the claims on Gold',
    );
});

test('that link shows only the claims on the division', async () => {
    await openTab('/admin/analytics?tab=claims&listing=id-Gold');

    expect(get).toHaveBeenCalledWith('/admin/event-claims', { params: { list: 'waiting', listing: 'id-Gold' } });
    expect(get).toHaveBeenCalledWith('/admin/event-claims', { params: { list: 'reviewed', listing: 'id-Gold' } });
    get.mockClear();

    await click(screen.getByRole('link', { name: 'Show every claim' }));

    expect(get).toHaveBeenCalledWith('/admin/event-claims', { params: { list: 'waiting' } });
    expect(screen.queryByText(/Only the claims on one listing/)).not.toBeInTheDocument();
});

test('each ticked division warns of what it will lose', async () => {
    waiting = scholarsClaim(
        divisionOf('Gold', { losesBadge: true, losesHeaderImage: true }),
        divisionOf('Silver', { losesBadge: true }),
    );
    await openTab();

    const goldLoses = "This host isn't verified, so Gold will lose its Verified badge and its own Header Image.";
    expect(claimBy('ace').getByText(goldLoses)).toBeInTheDocument();
    expect(
        claimBy('ace').getByText("This host isn't verified, so Silver will lose its Verified badge."),
    ).toBeInTheDocument();

    fireEvent.click(tick('Gold'));

    expect(claimBy('ace').queryByText(goldLoses)).not.toBeInTheDocument();
});

test('divisions that changed meanwhile reload, with the new one ticked and the picks kept', async () => {
    waiting = scholarsClaim(divisionOf('Gold'), divisionOf('Silver'));
    const detail = "This league's divisions have changed since you opened the claim. Check them again.";
    post.mockImplementationOnce(() => {
        waiting = scholarsClaim(divisionOf('Gold'), divisionOf('Silver'), divisionOf('Iron'));
        return Promise.reject(apiError(409, detail));
    });
    await openTab();
    fireEvent.click(tick('Silver'));

    await click(approveButton('ace'));

    expect(screen.getByRole('alert')).toHaveTextContent(`ace's claim for Scholars League wasn't approved: ${detail}`);
    expect(tick('Iron')).toBeChecked();
    expect(tick('Silver')).not.toBeChecked();
    expect(approveButton('ace')).toBeEnabled();
});

// ---- undoing an approval ----

const UNDO_REASON_LABEL = 'Reason for undoing (the host will see it)';
const undoToggle = () => claimBy('ace').getByRole('button', { name: /^Undo this approval/ });
const undoButton = () => claimBy('ace').getByRole('button', { name: /^Undo approval of/ });
const giveUndoReason = (reason: string) =>
    fireEvent.change(claimBy('ace').getByLabelText(UNDO_REASON_LABEL), { target: { value: reason } });

const nowOf = (listing: ClaimsOnListing['listing'], changes: Partial<ListingToTakeBack> = {}): ListingToTakeBack => ({
    listing,
    images: { bannerImg: null, headerImg: null },
    location: null,
    address: null,
    ...changes,
});
const approvedClaim = (listing = fragFest, changes: Partial<ClaimToReview> = {}) =>
    pageOf([
        { listing, claims: [claimOf('ace', { status: 'approved', reviewedAt: '2027-01-03T15:00:00Z', ...changes })] },
    ]);
const canUndo =
    (claim: Omit<ClaimToUndo, 'leftToUndo'>, leftToUndo: ClaimToUndo['leftToUndo'] = 'approval') =>
    () =>
        Promise.resolve({ data: { ...claim, leftToUndo } });
const openUndo = async () => {
    await openTab();
    await click(undoToggle());
};

test('undoing shows what the listing has now, sends the reason, then shows the claim as undone', async () => {
    reviewed = approvedClaim();
    toUndo = canUndo({
        ...nowOf(fragFest, {
            images: { bannerImg: 'https://example.com/banner.webp', headerImg: null },
            location: 'Chicago, IL',
            address: '1 Main St',
        }),
        divisions: [],
    });
    post.mockImplementation(async () => {
        reviewed = approvedClaim(fragFest, { status: 'revoked', reasonForHost: "You don't run it." });
    });
    await openTab();
    expect(get.mock.calls.filter(([path]) => path.endsWith('/undo'))).toEqual([]);

    await click(undoToggle());

    expect(undoToggle()).toHaveAttribute('aria-expanded', 'true');
    const claim = screen.getByRole('listitem', { name: 'Claim by ace' });
    expect(claim).toHaveTextContent('Frag Fest will have no owner or host.');
    expect(claim).toHaveTextContent('its event admins and pending invites are removed');
    expect(claim).toHaveTextContent("uSync staff have to put right what this host shouldn't have changed.");
    expect(claimBy('ace').getByRole('img', { name: 'Banner Image of Frag Fest' })).toHaveAttribute(
        'src',
        'https://example.com/banner.webp',
    );
    expect(claimBy('ace').getByText("uSync's default")).toBeInTheDocument();
    expect(claimBy('ace').getByText('1 Main St · Chicago, IL')).toBeInTheDocument();
    expect(claimBy('ace').queryByRole('group')).not.toBeInTheDocument();

    giveUndoReason(" You don't run it. ");
    await click(undoButton());

    expect(post.mock.calls).toEqual([['/admin/event-claims/claim-ace/undo', { reasonForHost: "You don't run it." }]]);
    expect(screen.getByRole('status')).toHaveTextContent("The approval of ace's claim for Frag Fest was undone.");
    expect(screen.getByRole('status')).toHaveFocus();
    const done = screen.getByRole('listitem', { name: 'Claim by ace' });
    expect(done).toHaveTextContent('Approval undone, approved');
    expect(done).toHaveTextContent("Reason the host was given: You don't run it.");
    expect(within(done).queryByRole('button', { name: /^Undo/ })).not.toBeInTheDocument();
});

test('undoing without a reason asks for one', async () => {
    reviewed = approvedClaim();
    toUndo = canUndo({ ...nowOf(fragFest), divisions: [] });
    await openUndo();

    await click(undoButton());

    expect(post).not.toHaveBeenCalled();
    const reason = claimBy('ace').getByLabelText(UNDO_REASON_LABEL);
    expect(reason).toHaveFocus();
    expect(reason).toHaveAccessibleDescription('Tell the host why, so they can sort it out.');
});

test("an approval that can't be undone says why, and only an approved claim has an undo", async () => {
    const reason = "uSync hosts this event now, so its owner can't be removed.";
    reviewed = pageOf([
        ...approvedClaim(fragFest, { cantUndoReason: reason }).listings,
        { listing: cashMatches, claims: [claimOf('bo', { status: 'rejected' })] },
    ]);
    await openTab();

    expect(undoToggle()).toBeDisabled();
    expect(undoToggle()).toHaveAccessibleDescription(reason);
    expect(claimBy('bo').queryByRole('button', { name: /^Undo/ })).not.toBeInTheDocument();
});

test("one that can't be undone any more once it's opened says why", async () => {
    reviewed = approvedClaim();
    const detail = "This claim's approval has already been undone.";
    toUndo = () => Promise.reject(apiError(409, detail));

    await openUndo();

    expect(claimBy('ace').getByRole('alert')).toHaveTextContent(detail);
    expect(claimBy('ace').queryByLabelText(UNDO_REASON_LABEL)).not.toBeInTheDocument();
});

test('an undo that got no answer keeps the reason', async () => {
    reviewed = approvedClaim();
    toUndo = canUndo({ ...nowOf(fragFest), divisions: [] });
    post.mockRejectedValue(new Error('Network Error'));
    await openUndo();

    giveUndoReason("You don't run it.");
    await click(undoButton());

    expect(claimBy('ace').getByRole('alert')).toHaveTextContent('Reload the page to check whether it was undone.');
    expect(claimBy('ace').getByLabelText(UNDO_REASON_LABEL)).toHaveValue("You don't run it.");
    expect(undoButton()).toBeEnabled();
});

const divisionNow = (name: string) => nowOf(divisionOf(name).listing);

test("a League Parent's divisions come ticked, and unticked ones stay the host's", async () => {
    reviewed = approvedClaim(scholars);
    toUndo = canUndo({ ...nowOf(scholars), divisions: [divisionNow('Gold'), divisionNow('Silver')] });
    post.mockResolvedValue({});
    await openUndo();

    expect(claimBy('ace').getByRole('group', { name: 'Divisions to take back too' })).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: 'Claim by ace' })).not.toHaveTextContent('bracket');
    expect(tick('Gold')).toBeChecked();
    expect(tick('Silver')).toBeChecked();
    fireEvent.click(tick('Silver'));
    giveUndoReason("You don't run it.");
    await click(undoButton());

    expect(post.mock.calls).toEqual([
        [
            '/admin/event-claims/claim-ace/undo',
            { reasonForHost: "You don't run it.", divisions: { included: ['id-Gold'], leftOut: ['id-Silver'] } },
        ],
    ]);
});

test('a division added meanwhile is shown, ticked, before anything is undone', async () => {
    reviewed = approvedClaim(scholars);
    toUndo = canUndo({ ...nowOf(scholars), divisions: [divisionNow('Gold'), divisionNow('Silver')] });
    const detail = "This league's divisions have changed since you opened the claim. Check them again.";
    post.mockImplementationOnce(() => {
        toUndo = canUndo({
            ...nowOf(scholars),
            divisions: [divisionNow('Gold'), divisionNow('Iron'), divisionNow('Silver')],
        });
        return Promise.reject(apiError(409, detail));
    });
    await openUndo();
    fireEvent.click(tick('Silver'));
    giveUndoReason("You don't run it.");

    await click(undoButton());

    expect(screen.getByRole('alert')).toHaveTextContent(
        `The approval of ace's claim for Scholars League wasn't undone: ${detail}`,
    );
    expect(tick('Iron')).toBeChecked();
    expect(tick('Silver')).not.toBeChecked();
    expect(claimBy('ace').getByLabelText(UNDO_REASON_LABEL)).toHaveValue("You don't run it.");
    expect(undoButton()).toBeEnabled();
});

// ---- taking back later what an undo left with the host ----

const REASON_FOR_PARENT = "You don't run it.";
const undoneClaim = (leftToUndo: ClaimToReview['leftToUndo'], changes: Partial<ClaimToReview> = {}) =>
    approvedClaim(scholars, { status: 'revoked', reasonForHost: REASON_FOR_PARENT, leftToUndo, ...changes });
const leftWithHost = (...names: string[]) =>
    canUndo({ ...nowOf(scholars), divisions: names.map(divisionNow) }, 'divisions');
const takeBackToggle = () => claimBy('ace').getByRole('button', { name: /^Take back more divisions/ });
const takeBackButton = () => claimBy('ace').getByRole('button', { name: /^Take back divisions from/ });
const giveTakeBackReason = (reason: string) =>
    fireEvent.change(claimBy('ace').getByLabelText('Reason for taking them back (the host will see it)'), {
        target: { value: reason },
    });
const openTakeBack = async () => {
    await openTab();
    await click(takeBackToggle());
};

test('an undone claim shows only the divisions the host still has, and takes back those ticked', async () => {
    reviewed = undoneClaim('divisions');
    toUndo = leftWithHost('Gold', 'Silver');
    post.mockImplementation(async () => {
        reviewed = undoneClaim(null);
    });
    await openTakeBack();

    const claim = screen.getByRole('listitem', { name: 'Claim by ace' });
    expect(claim).toHaveTextContent('Only these divisions are taken back. Scholars League itself stays as it is.');
    expect(claim).not.toHaveTextContent('will have no owner');
    expect(claimBy('ace').queryByLabelText('Scholars League now')).not.toBeInTheDocument();
    expect(claimBy('ace').getByLabelText('Gold now')).toBeInTheDocument();
    expect(claimBy('ace').getByRole('group', { name: 'Divisions to take back' })).toBeInTheDocument();
    expect(claimBy('ace').queryByRole('button', { name: /^Undo/ })).not.toBeInTheDocument();
    fireEvent.click(tick('Silver'));
    giveTakeBackReason("Gold isn't yours either.");
    await click(takeBackButton());

    expect(post.mock.calls).toEqual([
        [
            '/admin/event-claims/claim-ace/undo',
            { reasonForHost: "Gold isn't yours either.", divisions: { included: ['id-Gold'], leftOut: ['id-Silver'] } },
        ],
    ]);
    expect(screen.getByRole('status')).toHaveTextContent("Taken back from ace's claim for Scholars League: Gold.");
    expect(claimBy('ace').queryByRole('button', { name: /^(Undo|Take back)/ })).not.toBeInTheDocument();
});

test('undoing an approval that leaves divisions with the host closes the form, and offers them next', async () => {
    reviewed = approvedClaim(scholars);
    toUndo = canUndo({ ...nowOf(scholars), divisions: [divisionNow('Gold'), divisionNow('Silver')] });
    post.mockImplementation(async () => {
        reviewed = undoneClaim('divisions');
        toUndo = leftWithHost('Silver');
    });
    await openUndo();
    expect(screen.getByRole('listitem', { name: 'Claim by ace' })).toHaveTextContent('You can take them back later.');
    fireEvent.click(tick('Silver'));
    giveUndoReason(REASON_FOR_PARENT);
    await click(undoButton());

    expect(takeBackToggle()).toHaveAttribute('aria-expanded', 'false');
    expect(claimBy('ace').queryByRole('group')).not.toBeInTheDocument();

    await click(takeBackToggle());

    expect(claimBy('ace').queryByRole('checkbox', { name: 'Gold' })).not.toBeInTheDocument();
    expect(tick('Silver')).toBeChecked();
});

test('taking back none of them says what the API says, and keeps the form', async () => {
    reviewed = undoneClaim('divisions');
    toUndo = leftWithHost('Silver');
    post.mockRejectedValue(apiError(422, 'Pick at least one division to take back.'));
    await openTakeBack();
    fireEvent.click(tick('Silver'));
    giveTakeBackReason('Not yours.');

    await click(takeBackButton());

    expect(screen.getByRole('alert')).toHaveTextContent(
        "The rest of ace's claim for Scholars League wasn't taken back: Pick at least one division to take back.",
    );
    expect(tick('Silver')).not.toBeChecked();
    expect(takeBackButton()).toBeEnabled();
});

test("staff who can't take back the divisions left are told why", async () => {
    const reason = 'This is your own claim. Ask another staff member to review it.';
    reviewed = undoneClaim('divisions', { cantUndoReason: reason });
    await openTab();

    expect(takeBackToggle()).toBeDisabled();
    expect(takeBackToggle()).toHaveAccessibleDescription(reason);
});

test("an approval that gives the host nothing any more still says why it can't be undone", async () => {
    const reason = "Nobody owns this listing any more, so there's nothing to undo.";
    reviewed = approvedClaim(fragFest, { leftToUndo: null, cantUndoReason: reason });
    await openTab();

    expect(undoToggle()).toBeDisabled();
    expect(undoToggle()).toHaveAccessibleDescription(reason);
});

test('the divisions come from what is left once the form opens, even if another colleague undid the rest', async () => {
    reviewed = approvedClaim(scholars);
    toUndo = leftWithHost('Silver');
    await openUndo();

    expect(screen.getByRole('listitem', { name: 'Claim by ace' })).not.toHaveTextContent('will have no owner');
    expect(takeBackButton()).toBeInTheDocument();
});
