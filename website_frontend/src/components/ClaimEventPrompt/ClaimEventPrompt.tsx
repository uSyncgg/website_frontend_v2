import { Link, useLocation } from 'react-router';
import { useCurrentUser } from 'hooks';
import { claimEventUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import type { EventStage } from 'utils/eventStage';
import styles from './ClaimEventPrompt.module.css';

type ClaimableListing = {
    event_id?: string | null;
    /** Older API responses don't say. The claim page still refuses a listing that has one. */
    has_owner?: boolean;
    /** Only on what can also be hosted. */
    hosting?: ApiSchema<'LanInformationOut'>['hosting'];
    /** Listed platforms and League Parents have none. */
    stage?: EventStage;
};

// Bottom of a listing's page: "Own this event? Claim here", or "Do you run this?" of a platform or League Parent, on those that can be claimed. Everyone
// sees it; the claim page handles logging in (its route is behind RequireCompleteProfile, which
// comes back afterwards) and tells accounts without a host profile to make one.
export const ClaimEventPrompt = ({ event }: { event: ClaimableListing }) => {
    const { status } = useCurrentUser();
    const location = useLocation();
    const { event_id, has_owner, hosting, stage } = event;

    if (!event_id || status === 'loading') return null;
    if (has_owner || hosting === 'hosted' || stage === 'cancelled') return null;

    return (
        <p className={styles.prompt}>
            {stage === undefined ? 'Do you run this?' : 'Own this event?'} Claim{' '}
            <Link to={claimEventUrl(event_id)} state={{ eventPath: location.pathname }} className={styles.link}>
                here
            </Link>
        </p>
    );
};
