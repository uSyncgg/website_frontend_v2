import { Link } from 'react-router';
import { eventDashboardUrl } from 'routes/routePaths';
import { getApiErrorMessage, getLoadErrorMessage, isNotFound } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { EmptyState } from './HostPage';
import hostStyles from './Host.module.css';

type ListedEventUnavailableProps = {
    error: unknown;
    /** For an event that's there, but doesn't allow this. The API says why. */
    refusedTitle: string;
    onTryAgain: () => void;
};

/** Why a listed event didn't open for its owner to change. */
export const ListedEventUnavailable = ({ error, refusedTitle, onTryAgain }: ListedEventUnavailableProps) => {
    if (apiErrorStatus(error) === 409) {
        return (
            <EmptyState title={refusedTitle}>
                <p className={hostStyles.muted}>{getApiErrorMessage(error)}</p>
                <DashboardLink />
            </EmptyState>
        );
    }
    if (isNotFound(error)) {
        return (
            <EmptyState title="This event isn't here">
                <p className={hostStyles.muted}>It may have been deleted, or it belongs to another account.</p>
                <DashboardLink />
            </EmptyState>
        );
    }
    return (
        <EmptyState title="We couldn't load your event">
            <p className={hostStyles.muted}>{getLoadErrorMessage(error, 'Check your connection and try again.')}</p>
            <button type="button" className={hostStyles.secondaryBtn} onClick={onTryAgain}>
                Try again
            </button>
        </EmptyState>
    );
};

export const DashboardLink = () => (
    <Link to={eventDashboardUrl('hosting')} className={hostStyles.secondaryBtn}>
        Go to your Event Dashboard
    </Link>
);
