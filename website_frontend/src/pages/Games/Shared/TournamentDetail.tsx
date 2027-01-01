import { AddYourEventButton, BackButton, ClaimEventPrompt, EventInfoCard, SeoData, VerifiedText } from 'components';
import { findGameByApiName } from 'data/games';
import { useTournamentInfo } from 'hooks';
import { useRouteParams } from 'hooks/useRouteParams';
import { NotFound } from 'pages/NotFound';
import { Link } from 'react-router';
import { profileUrl, ROUTE_PATHS, tournamentUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import { getLoadErrorMessage } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { lastDayText, viewerStart } from 'utils/tournamentTimes';
import '../EventInformation.css';
import { costLines } from './EventPage/costLines';
import { EventHeader } from './EventPage/EventHeader';
import { CancelledBracketLink, EventMainButton } from './EventPage/EventMainButton';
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
        <div className="standardContainer">
            <SeoData title={data?.seo_title} description={data?.seo_description} canonicalPath={tournamentUrl(path)} />
            <EventHeader event={data} />
            <AddYourEventButton type="tournament" game={data?.game} />

            {data?.verified && (
                <div className="verifiedContainer">
                    <VerifiedText />
                </div>
            )}

            {data ? (
                <TournamentInformation tournament={data} />
            ) : (
                <p style={{ textAlign: 'center', color: 'white', fontSize: '1.5rem', padding: '2rem 0' }}>
                    {loading
                        ? 'Loading tournament info...'
                        : getLoadErrorMessage(error, 'Unable to load this tournament right now.')}
                </p>
            )}

            <div className="backButtonContainer">
                <BackButton path={tournamentsPage} />
            </div>
        </div>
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
