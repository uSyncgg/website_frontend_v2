import { AddYourEventButton, HeaderImage, HostedEvents, NoEvents, SeoData } from 'components';
import type { Game, LeaguesSection } from 'data/games';
import { useLeagueEvents } from 'hooks';
import type { ApiResponse } from 'types/api';
import { buildEventPath } from 'utils/eventPaths';
import { ListingBanner, SectionList, type Listing } from './SectionList';

type League = ApiResponse<'/events/leagues/{game}', 'get'>[number];

interface LeagueListing extends Listing {
    region: string;
    leagueType: string | null;
    hasDivisions: boolean;
}

const LEAGUE_TYPES = ['Collegiate', 'High School'];

const leagueType = (league: League) => {
    if (league.is_college) return 'Collegiate';
    return league.is_hs ? 'High School' : null;
};

const toListing = (league: League, sectionPath: string): LeagueListing => {
    // A host with League Divisions gets one banner for all of them, and only the divisions have a region.
    const divisions = 'leagues' in league && Array.isArray(league.leagues) ? league.leagues : [];
    const region = 'region' in league ? league.region : undefined;

    return {
        name: league.name,
        path: buildEventPath(sectionPath, league.path),
        imageUrl: league.banner_img,
        verified: !!league.verified,
        stage: 'stage' in league ? league.stage : undefined,
        region: (divisions.length > 0 ? divisions[0].region : region) || 'NA',
        leagueType: leagueType(league),
        hasDivisions: divisions.length > 0,
    };
};

export const LeaguesPage = ({ game, section }: { game: Game; section: LeaguesSection }) => {
    const { data, loading, error } = useLeagueEvents(game.apiName);
    const leagues: League[] = data || [];
    const listings = leagues.map((league) => toListing(league, section.path));

    return (
        <div className="standardContainer minorBottomSpace">
            <SeoData title={section.title} description={section.description} canonicalPath={section.path} />
            <HeaderImage title={section.heading} imageClass={section.headerClass} />

            <HostedEvents />

            <SectionList
                listings={listings}
                loading={loading}
                error={error}
                wording={{
                    loading: 'Loading leagues...',
                    error: 'Unable to load leagues right now.',
                    noMatch: 'No leagues match your filters.',
                }}
                whenEmpty={<NoEvents pageType="Leagues" />}
                leagueTypeFilter={{ options: LEAGUE_TYPES, optionOf: (league) => league.leagueType }}
                locationFilter={{
                    label: 'Location',
                    options: Array.from(new Set(listings.map((league) => league.region))),
                    optionOf: (league) => league.region,
                }}
                aboveResults={<AddYourEventButton />}
                renderBanner={(league) => (
                    <ListingBanner
                        key={league.path}
                        listing={league}
                        detail={league.leagueType ? `${league.region} | ${league.leagueType}` : league.region}
                        buttonTitle={league.hasDivisions ? 'All Leagues' : 'More Info'}
                    />
                )}
            />
        </div>
    );
};
