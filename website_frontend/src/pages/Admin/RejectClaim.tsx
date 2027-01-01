import { useId } from 'react';
import { rejectClaim } from 'services/claimReview';
import type { ClaimToReview } from 'services/claimReview';
import { ReasonForHost, useReasonForHost } from './ReasonForHost';
import type { ClaimRequest } from './useClaimRequest';
import styles from './AdminAnalytics.module.css';
import claimStyles from './ClaimsTab.module.css';

type RejectClaimProps = {
    claim: ClaimToReview;
    /** Whose claim it is and for what, such as "ace's claim for Frag Fest". */
    claimName: string;
    request: ClaimRequest;
    /** The element that says why it can't be approved, which is often why it can't be rejected either. */
    cantApproveId: string;
};

export const RejectClaim = ({ claim, claimName, request, cantApproveId }: RejectClaimProps) => {
    const cantRejectId = useId();
    const reason = useReasonForHost();
    const { cantApproveReason, cantRejectReason } = claim;
    const isSaidAbove = cantRejectReason === cantApproveReason;

    const reject = () => {
        if (!reason.require()) return;
        void request.send(() => rejectClaim(claim.id, reason.text), {
            happened: 'rejected',
            outcome: `${claimName} was rejected.`,
        });
    };

    return (
        <div className={claimStyles.furtherAction}>
            {!cantRejectReason && (
                <ReasonForHost
                    reason={reason}
                    label="Reason for rejecting"
                    missing="Tell the host why, so they know what to fix."
                />
            )}
            {cantRejectReason && !isSaidAbove && (
                <p id={cantRejectId} className={claimStyles.warning}>
                    {cantRejectReason}
                </p>
            )}
            <button
                type="button"
                className={styles.ghostButton}
                disabled={request.sending !== null || cantRejectReason !== null}
                aria-label={`Reject ${claimName}`}
                aria-describedby={cantRejectReason ? (isSaidAbove ? cantApproveId : cantRejectId) : undefined}
                onClick={reject}
            >
                {request.sending === 'rejected' ? 'Rejecting…' : 'Reject'}
            </button>
        </div>
    );
};
