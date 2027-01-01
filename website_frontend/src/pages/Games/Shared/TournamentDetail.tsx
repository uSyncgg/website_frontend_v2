import { ClaimEventPrompt, EventInfoCard } from 'components';
import { findGameByApiName } from 'data/games';
import { useTournamentInfo } from 'hooks';
import { useRouteParams } from 'hooks/useRouteParams';
import { NotFound } from 'pages/NotFound';
import { Link } from 'react-router';
import { profileUrl, ROUTE_PATHS, tournamentUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { lastDayText, viewerStart } from 'utils/tournamentTimes';
import { costLines } from './EventPage/costLines';
import { CancelledBracketLink, EventMainButton } from './EventPage/EventMainButton';
import { EventPageFrame } from './EventPage/EventPageFrame';
import styles from './EventPage/EventPage.module.css';
import { EventStageNotice } from './EventPage/EventStageNotice';
import { MatchSettings } from './EventPage/MatchSettings';

type Tournament = ApiSchema<'TournamentOut'>;

/** A listed or hosted tournament's Event Page. */
export const TournamentDetail = () => {
    const { '*': path } = useRouteParams(ROUTE_PATHS.tournament);
    const { data, loading, error } = useTournamentInfo(path);

    if (apiErrorStatus(error) === 404) return <NotFound />;

    const tournamentsPage = findGameByApiName(data?.game)?.sections.tournaments?.path ?? '/tournaments';
    return (
        <EventPageFrame
            type="tournament"
            typeName="tournament"
            event={data}
            game={data?.game}
            loading={loading}
            error={error}
            canonicalPath={tournamentUrl(path)}
            backPath={tournamentsPage}
        >
            {data && <TournamentInformation tournament={data} />}
        </EventPageFrame>
    );
};

const TournamentInformation = ({ tournament }: { tournament: Tournament }) => {
    const { event_id, hosting, stage, host, has_owner, starts_at, end_date, details } = tournament;
    const canBeClaimed = hosting === 'listed' && !has_owner && stage !== 'cancelled';
    return (
        <>
            <EventStageNotice stage={stage} />
            {host && (
                <p className={styles.host}>
                    Hosted by <Link to={profileUrl(host)}>{host.username}</Link>
                </p>
            )}
            <div className="eventInfoCardContainer">
                <div>
                    <EventInfoCard
                        title="Date"
                        infoList={[viewerStart(starts_at), ...(end_date === null ? [] : [lastDayText(end_date)])]}
                    />
                </div>
                <div>
                    <EventInfoCard title="Details" infoList={details} />
                </div>
                <div>
                    <EventInfoCard
                        title="Entry Fee"
                        infoList={costLines(tournament)}
                        footer={<EventMainButton event={tournament} />}
                    />
                </div>
                <MatchSettings tournament={tournament} />
            </div>
            <CancelledBracketLink event={tournament} />
            {canBeClaimed && <ClaimEventPrompt eventId={event_id} />}
        </>
    );
};
