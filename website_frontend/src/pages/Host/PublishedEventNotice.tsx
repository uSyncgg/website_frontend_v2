import { Link, useLocation, useNavigate } from 'react-router';
import { TOURNAMENT_PAGE_PATH } from 'utils/hostEvents';
import styles from './Host.module.css';

type PublishedEventState = { publishedTournament: string };

/** The navigation state that makes PublishedEventNotice say the tournament is live. */
export const publishedTournamentState = (name: string): PublishedEventState => ({ publishedTournament: name });

const isPublishedEventState = (state: unknown): state is PublishedEventState =>
    typeof state === 'object' &&
    state !== null &&
    'publishedTournament' in state &&
    typeof state.publishedTournament === 'string';

/** Tells a host who has just published a listed tournament that it's live, as it has no page to land on. */
export const PublishedEventNotice = () => {
    const { state, pathname, search }: { state: unknown; pathname: string; search: string } = useLocation();
    const navigate = useNavigate();
    if (!isPublishedEventState(state)) return null;
    return (
        <div className={styles.publishedNotice} role="status">
            <p>
                <strong>{state.publishedTournament}</strong> is live. Players can find it on the{' '}
                <Link to={TOURNAMENT_PAGE_PATH}>tournaments page</Link>.
            </p>
            {/* Cleared from the history too, or a refresh would show it again. */}
            <button type="button" onClick={() => void navigate(`${pathname}${search}`, { replace: true })}>
                Dismiss
            </button>
        </div>
    );
};
