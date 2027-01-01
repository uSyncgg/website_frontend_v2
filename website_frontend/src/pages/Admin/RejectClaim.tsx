import { useId, useRef, useState } from 'react';
import { rejectClaim } from 'services/claimReview';
import type { ClaimToReview } from 'services/claimReview';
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

/** What staff write here goes to the host, unlike the approval's note. */
export const RejectClaim = ({ claim, claimName, request, cantApproveId }: RejectClaimProps) => {
    const problemId = useId();
    const cantRejectId = useId();
    const [reason, setReason] = useState('');
    const [isMissing, setIsMissing] = useState(false);
    const field = useRef<HTMLTextAreaElement>(null);
    const { cantApproveReason, cantRejectReason } = claim;
    const isSaidAbove = cantRejectReason === cantApproveReason;

    const reject = () => {
        if (!reason.trim()) {
            setIsMissing(true);
            field.current?.focus();
            return;
        }
        void request.send(() => rejectClaim(claim.id, reason), {
            happened: 'rejected',
            outcome: `${claimName} was rejected.`,
        });
    };

    return (
        <div className={claimStyles.reject}>
            {!cantRejectReason && (
                <label className={claimStyles.note}>
                    Reason for rejecting (the host will see it)
                    <textarea
                        ref={field}
                        className={styles.input}
                        rows={2}
                        maxLength={2000}
                        value={reason}
                        aria-invalid={isMissing}
                        aria-describedby={isMissing ? problemId : undefined}
                        onChange={(event) => {
                            setReason(event.target.value);
                            setIsMissing(false);
                        }}
                    />
                </label>
            )}
            {isMissing && (
                <p id={problemId} className={claimStyles.problem}>
                    Tell the host why, so they know what to fix.
                </p>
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
