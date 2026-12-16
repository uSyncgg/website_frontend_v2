import { SECTION_LABELS, type Game, type PlatformsSection } from 'data/games';
import { useXpEvents } from 'hooks';
import { PlatformsPage } from './PlatformsPage';

export const HeadToHeadPage = ({ game, section }: { game: Game; section: PlatformsSection }) => {
    const { data, loading, error } = useXpEvents(game.apiName);

    return (
        <PlatformsPage
            section={section}
            heading={SECTION_LABELS.headToHead}
            platforms={data || []}
            loading={loading}
            error={error}
            wording={{
                loading: 'Loading head-to-head platforms...',
                error: 'Unable to load head-to-head platforms right now.',
            }}
        />
    );
};
