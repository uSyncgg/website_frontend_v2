import { useCallback, useId, useState } from 'react';
import { useRead } from 'hooks/useRead';
import { getClaimToUndo, undoClaim } from 'services/claimReview';
import type { ClaimToReview, ClaimToUndo, ListingToTakeBack } from 'services/claimReview';
import { getApiErrorMessage } from 'utils/apiError';
import { ReasonForHost, useReasonForHost } from './ReasonForHost';
import { useClaimRequest } from './useClaimRequest';
import type { Outcome } from './useClaimRequest';
import { usePickedDivisions } from './usePickedDivisions';
import styles from './AdminAnalytics.module.css';
import claimStyles from './ClaimsTab.module.css';

type UndoApprovalProps = {
    claim: ClaimToReview;
    /** Whose claim it is and for what, such as "ace's claim for Frag Fest". */
    claimName: string;
    onReviewed: (outcome: Outcome) => Promise<void>;
};

/** Takes a listing back from the host whose claim was approved. Whether staff can comes from the API. */
export const UndoApproval = ({ claim, claimName, onReviewed }: UndoApprovalProps) => {
    const reasonId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const { cantUndoReason } = claim;
    return (
        <div className={claimStyles.furtherAction}>
            {cantUndoReason && (
                <p id={reasonId} className={claimStyles.warning}>
                    {cantUndoReason}
                </p>
            )}
            <button
                type="button"
                className={styles.ghostButton}
                disabled={cantUndoReason !== null}
                aria-label={`Undo this approval: ${claimName}`}
                aria-describedby={cantUndoReason ? reasonId : undefined}
                aria-expanded={isOpen}
                onClick={() => setIsOpen(!isOpen)}
            >
                Undo this approval…
            </button>
            {isOpen && !cantUndoReason && <UndoForm claimId={claim.id} claimName={claimName} onReviewed={onReviewed} />}
        </div>
    );
};

type UndoFormProps = { claimId: string; claimName: string; onReviewed: (outcome: Outcome) => Promise<void> };

const UndoForm = ({ claimId, claimName, onReviewed }: UndoFormProps) => {
    const load = useCallback(() => getClaimToUndo(claimId), [claimId]);
    const { data: toUndo, loading, error, reload } = useRead(load);
    const reason = useReasonForHost();
    const divisions = usePickedDivisions();
    const request = useClaimRequest(`The approval of ${claimName}`, async (outcome) => {
        // Something changed since this was loaded, such as a division added to the League Parent.
        if (outcome.isProblem) reload();
        await onReviewed(outcome);
    });

    if (error) {
        return (
            <p role="alert" className={claimStyles.problem}>
                {getApiErrorMessage(error)}
            </p>
        );
    }
    if (!toUndo) return <p>Loading what it has now…</p>;

    const undo = () => {
        if (!reason.require()) return;
        const picked = divisions.pickedOf(toUndo.divisions.map(({ listing }) => listing.eventId));
        void request.send(() => undoClaim(claimId, reason.text, picked), {
            happened: 'undone',
            outcome: `The approval of ${claimName} was undone.`,
        });
    };

    return (
        <>
            <WhatUndoingDoes toUndo={toUndo} />
            <ListingNow now={toUndo} />
            {toUndo.divisions.length > 0 && (
                <fieldset className={claimStyles.divisions}>
                    <legend>Divisions to take back too</legend>
                    <p>This host got them with the claim. Those you untick stay theirs.</p>
                    <ul>
                        {toUndo.divisions.map((division) => {
                            const { eventId, name } = division.listing;
                            return (
                                <li key={eventId}>
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={!divisions.isLeftOut(eventId)}
                                            onChange={() => divisions.toggle(eventId)}
                                        />{' '}
                                        {name}
                                    </label>
                                    <ListingNow now={division} />
                                </li>
                            );
                        })}
                    </ul>
                </fieldset>
            )}
            <ReasonForHost
                reason={reason}
                label="Reason for undoing"
                missing="Tell the host why, so they can sort it out."
            />
            {request.error && (
                <p role="alert" className={claimStyles.problem}>
                    {request.error}
                </p>
            )}
            <button
                type="button"
                className={styles.ghostButton}
                disabled={loading || request.sending !== null}
                aria-label={`Undo approval of ${claimName}`}
                onClick={undo}
            >
                {request.sending ? 'Undoing…' : 'Undo approval'}
            </button>
        </>
    );
};

const WhatUndoingDoes = ({ toUndo }: { toUndo: ClaimToUndo }) => {
    const { name, kind } = toUndo.listing;
    const canHaveBracket = kind === 'lan' || kind === 'convention';
    return (
        <>
            <p>
                {name} will have no owner or host, and any host can claim it.
                {canHaveBracket && ' If it has a bracket, its event admins and pending invites are removed.'}
            </p>
            <p className={claimStyles.warning}>
                Nothing else is changed back. Its images{canHaveBracket && ', address, bracket'} and text stay as they
                are, so check them. uSync staff have to put right what this host shouldn't have changed.
            </p>
        </>
    );
};

const ListingNow = ({ now }: { now: ListingToTakeBack }) => {
    const { listing, images, location, address } = now;
    return (
        <dl className={claimStyles.facts} aria-label={`${listing.name} now`}>
            <ImageNow label="Banner" url={images.bannerImg} of={listing.name} />
            <ImageNow label="Header Image" url={images.headerImg} of={listing.name} />
            {location !== null && (
                <div>
                    <dt>Address</dt>
                    <dd>{address ? `${address} · ${location}` : location}</dd>
                </div>
            )}
        </dl>
    );
};

const ImageNow = ({ label, url, of }: { label: string; url: string | null | undefined; of: string }) => (
    <div>
        <dt>{label}</dt>
        <dd>
            {url ? <img src={url} alt={`${label} of ${of}`} className={claimStyles.imageNow} /> : "uSync's default"}
        </dd>
    </div>
);
