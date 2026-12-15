import { VerifiedEvents } from 'components';
import { useVerifiedEvents } from 'hooks';
import { buildEventPath } from 'utils/eventPaths';

const mapBucket = (items, { prefix, section, buttonTitle }) =>
    (items || []).map((item) => ({
        name: item.name,
        path: buildEventPath(prefix, item.path),
        imgUrl: item.banner_img,
        alt: item.name,
        buttonTitle,
        section,
    }));

export const VerifiedEventsShowcase = ({ game }) => {
    const { data, loading, error } = useVerifiedEvents(game.apiName);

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
                      prefix: `${game.path}/leagues`,
                      section: 'leagues',
                      buttonTitle: 'All Leagues',
                  }),
                  ...mapBucket(data.league_events, {
                      prefix: `${game.path}/leagues`,
                      section: 'leagues',
                      buttonTitle: 'More Info',
                  }),
                  ...mapBucket(data.wager_events, {
                      prefix: `${game.path}/wagers`,
                      section: 'wagers',
                      buttonTitle: 'More Info',
                  }),
                  ...mapBucket(data.xp_events, {
                      prefix: `${game.path}/head-to-head`,
                      section: 'headToHead',
                      buttonTitle: 'More Info',
                  }),
                  ...mapBucket(data.lan_events, { prefix: '/lans', section: 'lans', buttonTitle: 'More Info' }),
              ];

    return <VerifiedEvents events={events} />;
};
