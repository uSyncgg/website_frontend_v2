import { SECTION_LABELS, type Game, type PlatformsSection } from 'data/games';
import { useWagerEvents } from 'hooks';
import { PlatformsPage } from './PlatformsPage';

export const WagersPage = ({ game, section }: { game: Game; section: PlatformsSection }) => {
    const { data, loading, error } = useWagerEvents(game.apiName);

    return (
        <PlatformsPage
            section={section}
            heading={SECTION_LABELS.wagers}
            platforms={data || []}
            loading={loading}
            error={error}
            wording={{
                loading: 'Loading wagers...',
                error: 'Unable to load wagers right now.',
            }}
        />
    );
};
