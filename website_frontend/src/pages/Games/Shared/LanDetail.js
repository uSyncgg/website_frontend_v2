import { EventInfoCard, ClaimEventPrompt } from 'components';
import { useParams } from 'react-router';
import { useLanInfo } from 'hooks';
import { CONVENTIONS, findLanGroup } from 'data/lanMarkers';
import { NotFound } from 'pages/NotFound';
import { lanUrl, passesUrl } from 'routes/routePaths';
import { costLines } from './EventPage/costLines';
import { CancelledBracketLink, EventMainButton } from './EventPage/EventMainButton';
import { EventPageFrame } from './EventPage/EventPageFrame';
import { EventStageNotice } from './EventPage/EventStageNotice';
import { HostedBy } from './EventPage/HostedBy';
import { LanBracketLink } from './LanBracketLink';

export const LanDetail = () => {
    const params = useParams();
    const slug = params['*'];
    const { data, loading, error } = useLanInfo(slug);

    if (error?.response?.status === 404) {
        return <NotFound />;
    }

    const sectionPath = findLanGroup(data?.game)?.path ?? '/lans/all';

    return (
        <EventPageFrame
            type="lan"
            typeName="LAN"
            event={data}
            game={data?.game}
            loading={loading}
            error={error}
            canonicalPath={lanUrl(slug)}
            backPath={sectionPath}
        >
            {data && <LanInformation lan={data} slug={slug} />}
        </EventPageFrame>
    );
};

const LanInformation = ({ lan, slug }) => (
    <>
        <EventStageNotice stage={lan.stage} />
        <HostedBy host={lan.host} />
        <div className="eventInfoCardContainer">
            <div>
                <EventInfoCard title={'Date/Place'} infoList={[lan.date, lan.location]} />
            </div>

            <div>
                <EventInfoCard title={'Details'} infoList={lan.details} />
            </div>

            <div>
                <EventInfoCard
                    title={'Entry Fee'}
                    infoList={costLines(lan, lan.game === CONVENTIONS ? 'person' : 'player')}
                    footer={
                        <EventMainButton
                            event={lan}
                            passes={
                                lan.usync_pass || lan.passes_on_sale
                                    ? { url: passesUrl(slug), onSale: lan.passes_on_sale }
                                    : null
                            }
                        />
                    }
                />
            </div>
        </div>

        <CancelledBracketLink event={lan} />
        {lan.hosting === 'listed' && <LanBracketLink path={slug} />}
        <ClaimEventPrompt event={lan} />
    </>
);
