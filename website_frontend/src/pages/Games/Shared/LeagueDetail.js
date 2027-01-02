import { EventInfoCard, HostBanner, ClaimEventPrompt } from 'components';
import { useParams } from 'react-router';
import { useLeagueInfo } from 'hooks';
import { buildEventPath } from 'utils/eventPaths';
import { NotFound } from 'pages/NotFound';
import { EventMainButton } from './EventPage/EventMainButton';
import { EventPageFrame } from './EventPage/EventPageFrame';
import { EventStageNotice } from './EventPage/EventStageNotice';
import { HostedBy } from './EventPage/HostedBy';
import { leagueTimes } from './EventPage/leagueTimes';

export const LeagueDetail = ({ game, sectionPath }) => {
    const params = useParams();
    const slug = params['*'];
    const { data, loading, error } = useLeagueInfo(game, slug);

    if (error?.response?.status === 404) {
        return <NotFound />;
    }

    const parentSegments = slug.split('/').slice(0, -1);
    const backPath = parentSegments.length > 0 ? buildEventPath(sectionPath, parentSegments.join('/')) : sectionPath;
    const isParent = Array.isArray(data?.leagues);

    return (
        <EventPageFrame
            type="league"
            typeName="league"
            event={data}
            game={game}
            loading={loading}
            error={error}
            canonicalPath={buildEventPath(sectionPath, slug)}
            backPath={backPath}
        >
            {data && (
                <>
                    {isParent ? (
                        <>
                            <HostedBy host={data.host} />
                            <LeagueChildren leagues={data.leagues} sectionPath={sectionPath} />
                        </>
                    ) : (
                        <LeagueInformation league={data} />
                    )}
                    <ClaimEventPrompt event={data} />
                </>
            )}
        </EventPageFrame>
    );
};

const LeagueChildren = ({ leagues, sectionPath }) => (
    <div className="eventBannerContainer">
        {leagues
            .slice()
            .sort((a, b) => (b.verified ? 1 : 0) - (a.verified ? 1 : 0))
            .map((child) => {
                const childPath = buildEventPath(sectionPath, child.path);
                return (
                    <HostBanner key={childPath} path={childPath}>
                        <HostBanner.Title path={childPath} verified={child.verified} stage={child.stage}>
                            {child.name}
                        </HostBanner.Title>
                        <HostBanner.Image
                            path={childPath}
                            imgUrl={child.banner_img}
                            alt={child.name}
                            verified={child.verified}
                        />
                        <HostBanner.Region>{`${child.team_size} - ${child.region}`}</HostBanner.Region>
                        <HostBanner.Button title={'More Info'} path={childPath} />
                    </HostBanner>
                );
            })}
    </div>
);

const LeagueInformation = ({ league }) => (
    <>
        <EventStageNotice stage={league.stage} />
        <HostedBy host={league.host} />
        <div className="eventInfoCardContainer">
            <div>
                <EventInfoCard
                    title={'Date'}
                    infoList={leagueTimes(league)}
                    regionTitle={'Region/Type'}
                    regionInfoList={[`${league.team_size} - ${league.region}`]}
                />
            </div>

            <div>
                <EventInfoCard title={'Details'} infoList={league.details} />
            </div>

            <div>
                <EventInfoCard
                    title={'Entry Fee'}
                    infoList={league.fee_details}
                    footer={<EventMainButton event={league} />}
                />
            </div>
        </div>
    </>
);
