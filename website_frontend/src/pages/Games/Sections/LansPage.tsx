import { useMemo } from 'react';
import { AddYourEventButton, HostedEvents, LanMap, NoEvents, SeoData } from 'components';
import type { Game, LansSection } from 'data/games';
import { toLanMarkers } from 'data/lanMarkers';
import { useLanEvents } from 'hooks';
import type { ApiResponse } from 'types/api';
import { buildEventPath } from 'utils/eventPaths';
import { getStateFromLocation } from 'utils/location';
import { ListingBanner, SectionList, type Listing } from './SectionList';

type Lan = ApiResponse<'/events/lans/{game}', 'get'>[number];

interface LanListing extends Listing {
    location: string;
    state: string;
}

// A LAN's own page is under /lans, whichever game it's for.
const toListing = (lan: Lan): LanListing => ({
    name: lan.name,
    path: buildEventPath('/lans', lan.path),
    imageUrl: lan.banner_img,
    verified: !!lan.verified,
    location: lan.location,
    state: getStateFromLocation(lan.location),
});

export const LansPage = ({ game, section }: { game: Game; section: LansSection }) => {
    const { data, loading, error } = useLanEvents(game.apiName);
    const lans: Lan[] = data || [];
    const listings = lans.map(toListing);
    const markers = useMemo(() => toLanMarkers(data, game.apiName), [data, game.apiName]);

    return (
        <div className="standardContainer minorBottomSpace">
            <SeoData title={section.title} description={section.description} canonicalPath={section.path} />

            <div className="lanMapContainer">
                <LanMap markers={markers} game={game.apiName} />
            </div>

            <HostedEvents />

            <SectionList
                listings={listings}
                loading={loading}
                error={error}
                wording={{
                    loading: 'Loading LANs...',
                    error: 'Unable to load LANs right now.',
                    noMatch: 'No results match your filters.',
                }}
                whenEmpty={<NoEvents pageType="LANs" />}
                locationFilter={{
                    label: 'State',
                    options: Array.from(new Set(listings.map((lan) => lan.state))).sort(),
                    optionOf: (lan) => lan.state,
                }}
                aboveResults={<AddYourEventButton />}
                renderBanner={(lan) => <ListingBanner key={lan.path} listing={lan} detail={lan.location} />}
            />
        </div>
    );
};
