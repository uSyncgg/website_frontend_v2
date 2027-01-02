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

/**
 * Takes a listing back from the host whose claim was approved, or later the divisions that left with them. Whether staff
 * can, and what there is to take back, come from the API.
 */
export const UndoApproval = ({ claim, claimName, onReviewed }: UndoApprovalProps) => {
    const reasonId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const { cantUndoReason } = claim;
    const action = claim.leftToUndo === 'divisions' ? 'Take back more divisions' : 'Undo this approval';
    const afterUndo = async (outcome: Outcome) => {
        // What the form shows is gone by then, but the claim can still have divisions to take back.
        if (!outcome.isProblem) setIsOpen(false);
        await onReviewed(outcome);
    };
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
                aria-label={`${action}: ${claimName}`}
                aria-describedby={cantUndoReason ? reasonId : undefined}
                aria-expanded={isOpen}
                onClick={() => setIsOpen(!isOpen)}
            >
                {action}…
            </button>
            {isOpen && !cantUndoReason && <UndoForm claimId={claim.id} claimName={claimName} onReviewed={afterUndo} />}
        </div>
    );
};

type UndoFormProps = { claimId: string; claimName: string; onReviewed: (outcome: Outcome) => Promise<void> };

const UndoForm = ({ claimId, claimName, onReviewed }: UndoFormProps) => {
    const load = useCallback(() => getClaimToUndo(claimId), [claimId]);
    const { data: toUndo, loading, error, reload } = useRead(load);
    const reason = useReasonForHost();
    const divisions = usePickedDivisions();
    const onlyDivisions = toUndo?.leftToUndo === 'divisions';
    const request = useClaimRequest(`The ${onlyDivisions ? 'rest' : 'approval'} of ${claimName}`, async (outcome) => {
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

    const [sendLabel, sendingLabel] = onlyDivisions
        ? ['Take back divisions', 'Taking back…']
        : ['Undo approval', 'Undoing…'];
    const undo = () => {
        if (!reason.require()) return;
        const picked = divisions.pickedOf(toUndo.divisions.map(({ listing }) => listing.eventId));
        const takenBack = toUndo.divisions.filter(({ listing }) => !divisions.isLeftOut(listing.eventId));
        void request.send(
            () => undoClaim(claimId, reason.text, picked),
            onlyDivisions
                ? {
                      happened: 'taken back',
                      outcome: `Taken back from ${claimName}: ${takenBack.map(({ listing }) => listing.name).join(', ')}.`,
                  }
                : { happened: 'undone', outcome: `The approval of ${claimName} was undone.` },
        );
    };

    return (
        <>
            <WhatUndoingDoes toUndo={toUndo} />
            {!onlyDivisions && <ListingNow now={toUndo} />}
            {toUndo.divisions.length > 0 && (
                <fieldset className={claimStyles.divisions}>
                    <legend>{onlyDivisions ? 'Divisions to take back' : 'Divisions to take back too'}</legend>
                    <p>
                        This host got them with the claim. Those you untick stay theirs. You can take them back later.
                    </p>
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
                label={onlyDivisions ? 'Reason for taking them back' : 'Reason for undoing'}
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
                aria-label={`${onlyDivisions ? 'Take back divisions from' : 'Undo approval of'} ${claimName}`}
                onClick={undo}
            >
                {request.sending ? sendingLabel : sendLabel}
            </button>
        </>
    );
};

const WhatUndoingDoes = ({ toUndo }: { toUndo: ClaimToUndo }) => {
    const { name, kind } = toUndo.listing;
    const canHaveBracket = kind === 'lan' || kind === 'convention';
    const onlyDivisions = toUndo.leftToUndo === 'divisions';
    return (
        <>
            <p>
                {onlyDivisions
                    ? `Only these divisions are taken back. ${name} itself stays as it is.`
                    : `${name} will have no owner or host.`}
                {canHaveBracket && ' If it has a bracket, its event admins and pending invites are removed.'}
            </p>
            <p className={claimStyles.warning}>
                Nothing else is changed back. {onlyDivisions ? 'Their' : 'Its'} images
                {canHaveBracket && ', address, bracket'} and text stay as they are, so check them. uSync staff have to
                put right what this host shouldn't have changed.
            </p>
        </>
    );
};

const ListingNow = ({ now }: { now: ListingToTakeBack }) => {
    const { listing, images, location, address } = now;
    return (
        <dl className={claimStyles.facts} aria-label={`${listing.name} now`}>
            <ImageNow label="Banner Image" url={images.bannerImg} of={listing.name} />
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
