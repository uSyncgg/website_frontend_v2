import { SeoData, EventInfoCard, BackButton, VerifiedText, AddYourEventButton, ClaimEventPrompt } from 'components';
import { useParams } from 'react-router';
import { useLanInfo } from 'hooks';
import { CONVENTIONS, findLanGroup } from 'data/lanMarkers';
import { NotFound } from 'pages/NotFound';
import '../EventInformation.css';
import { lanUrl, passesUrl } from 'routes/routePaths';
import { getLoadErrorMessage } from 'utils/apiError';
import { costLines } from './EventPage/costLines';
import { EventHeader } from './EventPage/EventHeader';
import { CancelledBracketLink, EventMainButton } from './EventPage/EventMainButton';
import { EventStageNotice } from './EventPage/EventStageNotice';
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
        <div className="standardContainer">
            <SeoData title={data?.seo_title} description={data?.seo_description} canonicalPath={lanUrl(slug)} />
            <EventHeader event={data} />
            <AddYourEventButton type="lan" game={data?.game} />

            {data?.verified && (
                <div className="verifiedContainer">
                    <VerifiedText />
                </div>
            )}

            {loading ? (
                <p style={{ textAlign: 'center', color: 'white', fontSize: '1.5rem', padding: '2rem 0' }}>
                    Loading LAN info...
                </p>
            ) : error || !data ? (
                <p style={{ textAlign: 'center', color: 'white', fontSize: '1.5rem', padding: '2rem 0' }}>
                    {getLoadErrorMessage(error, 'Unable to load this LAN right now.')}
                </p>
            ) : (
                <>
                    <EventStageNotice stage={data.stage} />
                    <div className="eventInfoCardContainer">
                        <div>
                            <EventInfoCard title={'Date/Place'} infoList={[data.date, data.location]} />
                        </div>

                        <div>
                            <EventInfoCard title={'Details'} infoList={data.details} />
                        </div>

                        <div>
                            <EventInfoCard
                                title={'Entry Fee'}
                                infoList={costLines(data, data.game === CONVENTIONS ? 'person' : 'player')}
                                footer={
                                    <EventMainButton
                                        event={data}
                                        passes={
                                            data.usync_pass || data.passes_on_sale
                                                ? { url: passesUrl(slug), onSale: data.passes_on_sale }
                                                : null
                                        }
                                    />
                                }
                            />
                        </div>
                    </div>
                </>
            )}

            {!loading && data?.hosting === 'hosted' && <CancelledBracketLink event={data} />}
            {!loading && data?.hosting === 'listed' && <LanBracketLink path={slug} />}

            {!loading && data?.hosting === 'listed' && <ClaimEventPrompt eventId={data.event_id} />}

            <div className="backButtonContainer">
                <BackButton path={sectionPath} />
            </div>
        </div>
    );
};
