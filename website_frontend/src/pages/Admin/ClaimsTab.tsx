import { useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useClaimsToReview } from 'hooks/useClaimsToReview';
import type { ClaimsToReview } from 'hooks/useClaimsToReview';
import { claimsTabUrl } from 'routes/routePaths';
import { approveClaim } from 'services/claimReview';
import type { ClaimsOnListing, ClaimToReview } from 'services/claimReview';
import { CLAIM_ROLE_LABELS, CONTACT_METHOD_LABELS } from 'utils/eventClaims';
import { formatDate } from 'utils/formatDate';
import { LISTED_TYPE_LABELS } from 'utils/listedEvents';
import { DivisionsToGive, useDivisionsToGive } from './DivisionsToGive';
import { ProfileName } from './ProfileName';
import { ProofPicture } from './ProofPicture';
import { RejectClaim } from './RejectClaim';
import { UndoApproval } from './UndoApproval';
import { useClaimRequest } from './useClaimRequest';
import type { Outcome } from './useClaimRequest';
import styles from './AdminAnalytics.module.css';
import claimStyles from './ClaimsTab.module.css';

// uSync staff compare the Event Claims waiting on each listing, approve or reject each, and undo approvals. Whether they can, and
// what the listing loses by it, come from the API.

const KIND_LABELS: Record<ClaimsOnListing['listing']['kind'], string> = {
    ...LISTED_TYPE_LABELS,
    league_parent: 'League parent',
    wager: 'Wager platform',
    head_to_head: 'Head-to-head platform',
};

const STATUS_LABELS: Record<ClaimToReview['status'], string> = {
    pending: 'Waiting',
    approved: 'Approved',
    rejected: 'Rejected',
    revoked: 'Approval undone',
};

export const ClaimsTab = () => {
    const onlyListing = useSearchParams()[0].get('listing');
    const waiting = useClaimsToReview('waiting', onlyListing);
    const reviewed = useClaimsToReview('reviewed', onlyListing);
    const [outcome, setOutcome] = useState<Outcome | null>(null);
    const outcomeMessage = useRef<HTMLParagraphElement>(null);

    // The claim is gone from the list by then, and the focus with it.
    const afterReview = async (result: Outcome) => {
        setOutcome(result);
        await Promise.all([waiting.reload(), reviewed.reload()]);
        outcomeMessage.current?.focus();
    };

    return (
        <>
            {outcome && (
                <p
                    ref={outcomeMessage}
                    tabIndex={-1}
                    role={outcome.isProblem ? 'alert' : 'status'}
                    className={outcome.isProblem ? claimStyles.problem : claimStyles.done}
                >
                    {outcome.text}
                </p>
            )}
            {onlyListing && (
                <p>
                    Only the claims on one listing are shown. <Link to={claimsTabUrl()}>Show every claim</Link>
                </p>
            )}
            <ClaimSection title="Waiting for a review" list={waiting} none="No claims are waiting.">
                {(claim, listing) => (
                    <WaitingClaim key={claim.id} claim={claim} listing={listing} onReviewed={afterReview} />
                )}
            </ClaimSection>
            <ClaimSection title="Reviewed" list={reviewed} none="No claims have been reviewed yet.">
                {(claim, listing) => (
                    <ReviewedClaim key={claim.id} claim={claim} listing={listing} onReviewed={afterReview} />
                )}
            </ClaimSection>
        </>
    );
};

type ClaimSectionProps = {
    title: string;
    list: ClaimsToReview;
    none: string;
    children: (claim: ClaimToReview, listing: ClaimsOnListing['listing']) => ReactNode;
};

const ClaimSection = ({ title, list, none, children }: ClaimSectionProps) => {
    const titleId = useId();
    const { events: listings, loading, error, hasMore, loadMore } = list;
    const loadedNone = listings.length === 0;
    return (
        <section className={styles.card} aria-labelledby={titleId} aria-busy={loading}>
            <h2 id={titleId} className={styles.cardTitle}>
                {title}
            </h2>
            {loadedNone && !error && <p className={styles.cardSubtitle}>{loading ? 'Loading claims…' : none}</p>}
            {listings.map(({ id, listing, claims }) => (
                <article key={id} className={claimStyles.listing} aria-label={listing.name}>
                    <h3 className={claimStyles.listingName}>
                        {listing.path ? <Link to={listing.path}>{listing.name}</Link> : listing.name}
                    </h3>
                    <p className={styles.cardSubtitle}>
                        {[KIND_LABELS[listing.kind], listing.verified && 'Verified'].filter(Boolean).join(' · ')}
                        {claims.length > 1 && ` · ${claims.length} claims to compare`}
                    </p>
                    <ul className={claimStyles.claims}>{claims.map((claim) => children(claim, listing))}</ul>
                </article>
            ))}
            {error && (
                <p role="alert" className={claimStyles.problem}>
                    {error}
                </p>
            )}
            {(hasMore || (error && loadedNone)) && (
                <button
                    type="button"
                    className={styles.ghostButton}
                    disabled={loading}
                    aria-label={`${loadedNone ? 'Try again' : 'Show more'}: ${title}`}
                    onClick={() => void loadMore()}
                >
                    {loadedNone ? 'Try again' : 'Show more'}
                </button>
            )}
        </section>
    );
};

/** What a claim says, waiting or reviewed. */
const ClaimFacts = ({ claim }: { claim: ClaimToReview }) => (
    <>
        <dl className={claimStyles.facts}>
            <Fact label="Host profile">
                {claim.hostProfile ? (
                    <ProfileName username={claim.hostProfile.username} publicId={claim.hostProfile.public_id} />
                ) : (
                    'Deleted'
                )}
            </Fact>
            <Fact label="Account email">{claim.accountEmail}</Fact>
            <Fact label="Role">{CLAIM_ROLE_LABELS[claim.role]}</Fact>
            <Fact label="Contact">
                {claim.contact} ({CONTACT_METHOD_LABELS[claim.contactMethod]})
            </Fact>
            <Fact label="Filed">{formatDate(claim.createdAt)}</Fact>
            <Fact label="Explanation">
                <span className={claimStyles.typedText}>{claim.description}</span>
            </Fact>
        </dl>
        {claim.hasProof ? (
            <ProofPicture claimId={claim.id} claimant={claimantName(claim)} />
        ) : (
            <p className={styles.cardSubtitle}>The proof picture was deleted.</p>
        )}
    </>
);

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
    <div>
        <dt>{label}</dt>
        <dd>{children}</dd>
    </div>
);

const claimantName = ({ hostProfile, accountEmail }: ClaimToReview) => hostProfile?.username ?? accountEmail;

const claimNameOf = (claim: ClaimToReview, listing: ClaimsOnListing['listing']) =>
    `${claimantName(claim)}'s claim for ${listing.name}`;

type ClaimProps = {
    claim: ClaimToReview;
    listing: ClaimsOnListing['listing'];
    onReviewed: (outcome: Outcome) => Promise<void>;
};

const WaitingClaim = ({ claim, listing, onReviewed }: ClaimProps) => {
    const reasonId = useId();
    const [note, setNote] = useState('');
    const divisions = useDivisionsToGive(claim.divisions);
    const claimant = claimantName(claim);
    const claimName = claimNameOf(claim, listing);
    const request = useClaimRequest(claimName, onReviewed);
    const { cantApproveReason } = claim;

    const approve = () =>
        request.send(() => approveClaim(claim.id, note, divisions.picked), {
            happened: 'approved',
            outcome: `${claimant} now owns ${listing.name}.`,
        });

    return (
        <li className={claimStyles.claim} aria-label={`Claim by ${claimant}`}>
            <ClaimFacts claim={claim} />
            {claim.losesBadge && (
                <p className={claimStyles.warning}>
                    <strong>Before you approve:</strong> this host isn't verified, so {listing.name} will lose its
                    Verified badge{claim.losesHeaderImage && ' and its own Header Image'}.
                </p>
            )}
            <DivisionsToGive divisions={divisions} />
            <label className={claimStyles.note}>
                Note (optional, only uSync staff see it)
                <textarea
                    className={styles.input}
                    rows={2}
                    maxLength={2000}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                />
            </label>
            {cantApproveReason && (
                <p id={reasonId} className={claimStyles.warning}>
                    {cantApproveReason}
                </p>
            )}
            {request.error && (
                <p role="alert" className={claimStyles.problem}>
                    {request.error}
                </p>
            )}
            <button
                type="button"
                className={claimStyles.approve}
                disabled={request.sending !== null || cantApproveReason !== null}
                aria-label={`Approve ${claimName}`}
                aria-describedby={cantApproveReason ? reasonId : undefined}
                onClick={() => void approve()}
            >
                {request.sending === 'approved' ? 'Approving…' : 'Approve'}
            </button>
            <RejectClaim claim={claim} claimName={claimName} request={request} cantApproveId={reasonId} />
        </li>
    );
};

const ReviewedClaim = ({ claim, listing, onReviewed }: ClaimProps) => (
    <li className={claimStyles.claim} aria-label={`Claim by ${claimantName(claim)}`}>
        <p className={claimStyles.status}>
            {STATUS_LABELS[claim.status]}
            {/* An undone one was approved then, and not undone. */}
            {claim.reviewedAt && `${claim.status === 'revoked' ? ', approved' : ''} ${formatDate(claim.reviewedAt)}`}
        </p>
        <ClaimFacts claim={claim} />
        {claim.staffNote && <p>Staff note: {claim.staffNote}</p>}
        {claim.reasonForHost && <p>Reason the host was given: {claim.reasonForHost}</p>}
        {claim.status === 'approved' && (
            <UndoApproval claim={claim} claimName={claimNameOf(claim, listing)} onReviewed={onReviewed} />
        )}
    </li>
);
