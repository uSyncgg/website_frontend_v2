import { HeaderImage, SectionHeading, SeoData, WaysToCompete } from 'components';
import { SECTION_LABELS, type Game, type GameSectionKey } from 'data/games';
import { VerifiedEventsShowcase } from './Shared/VerifiedEventsShowcase';
import './EventBanners.css';

const TILES: { key: GameSectionKey; name: string; blurb: string }[] = [
    { key: 'leagues', name: SECTION_LABELS.leagues, blurb: 'Multi-week seasons with standings' },
    { key: 'lans', name: SECTION_LABELS.lans, blurb: 'In-person events' },
    { key: 'tournaments', name: 'Online Tournaments', blurb: 'Bracket play, credits or free entry' },
    { key: 'wagers', name: SECTION_LABELS.wagers, blurb: 'Stake-based matches through a verified host' },
    { key: 'headToHead', name: SECTION_LABELS.headToHead, blurb: 'Challenge a specific opponent' },
];

export const GameHub = ({ game }: { game: Game }) => {
    const { hub, path, sections } = game;
    const tiles = TILES.map((tile) => ({
        ...tile,
        path: sections[tile.key]?.path ?? '/Comingsoon',
        live: sections[tile.key] !== undefined,
    }));

    return (
        <div className="standardContainer">
            <SeoData title={hub.title} description={hub.description} canonicalPath={path} />
            <HeaderImage
                imageClass={hub.headerClass}
                title={hub.heading}
                eyebrow={hub.eyebrow}
                subtext={hub.description}
            />

            <SectionHeading>Ways to Compete</SectionHeading>
            <WaysToCompete formats={tiles} />

            <SectionHeading>Verified Events</SectionHeading>
            <VerifiedEventsShowcase game={game} />
        </div>
    );
};
