import { HeaderImage, SeoData } from 'components';
import type { PlatformsSection } from 'data/games';
import type { ApiResponse } from 'types/api';
import { buildEventPath } from 'utils/eventPaths';
import { ListingBanner, SectionList } from './SectionList';

type Platform = ApiResponse<'/events/wagers/{game}' | '/events/head-to-head/{game}', 'get'>[number];

interface PlatformsPageProps {
    section: PlatformsSection;
    heading: string;
    platforms: Platform[];
    loading: boolean;
    error: unknown;
    wording: { loading: string; error: string };
}

/** What the wagers and head-to-head pages share: both list Listed Platforms. */
export const PlatformsPage = ({ section, heading, platforms, loading, error, wording }: PlatformsPageProps) => (
    <div className="standardContainer minorBottomSpace">
        <SeoData title={section.title} description={section.description} canonicalPath={section.path} />
        <HeaderImage title={heading} imageClass={section.headerClass} />

        <SectionList
            listings={platforms.map((platform) => ({
                name: platform.name,
                path: buildEventPath(section.path, platform.path),
                imageUrl: platform.banner_img,
                verified: !!platform.verified,
            }))}
            loading={loading}
            error={error}
            wording={{ ...wording, noMatch: 'No results match your filters.' }}
            renderBanner={(platform) => <ListingBanner key={platform.path} listing={platform} />}
        />
    </div>
);
