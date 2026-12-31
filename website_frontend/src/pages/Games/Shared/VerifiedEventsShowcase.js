import { VerifiedEvents } from 'components';
import { useVerifiedEvents } from 'hooks';
import { lanUrl } from 'routes/routePaths';
import { buildEventPath } from 'utils/eventPaths';

const sectionUrlBuilder = (gameSection) => gameSection && ((path) => buildEventPath(gameSection.path, path));

const mapBucket = (items, { urlOf, section, buttonTitle }) => {
    // Without the Game Section, the event has no page to link to.
    if (!urlOf) return [];

    return (items || []).map((item) => ({
        name: item.name,
        path: urlOf(item.path),
        imgUrl: item.banner_img,
        alt: item.name,
        stage: item.stage,
        buttonTitle,
        section,
    }));
};

export const VerifiedEventsShowcase = ({ game }) => {
    const { data, loading, error } = useVerifiedEvents(game.apiName);
    const { leagues, wagers, headToHead } = game.sections;

    if (loading) {
        return (
            <p style={{ textAlign: 'center', color: 'white', fontSize: '1.5rem', padding: '2rem 0' }}>
                Loading verified events...
            </p>
        );
    }

    const events =
        error || !data
            ? []
            : [
                  ...mapBucket(data.league_parent_events, {
                      urlOf: sectionUrlBuilder(leagues),
                      section: 'leagues',
                      buttonTitle: 'All Leagues',
                  }),
                  ...mapBucket(data.league_events, {
                      urlOf: sectionUrlBuilder(leagues),
                      section: 'leagues',
                      buttonTitle: 'More Info',
                  }),
                  ...mapBucket(data.wager_events, {
                      urlOf: sectionUrlBuilder(wagers),
                      section: 'wagers',
                      buttonTitle: 'More Info',
                  }),
                  ...mapBucket(data.xp_events, {
                      urlOf: sectionUrlBuilder(headToHead),
                      section: 'headToHead',
                      buttonTitle: 'More Info',
                  }),
                  ...mapBucket(data.lan_events, { urlOf: lanUrl, section: 'lans', buttonTitle: 'More Info' }),
              ];

    return <VerifiedEvents events={events} />;
};
