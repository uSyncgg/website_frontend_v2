import { useState, type ReactNode } from 'react';
import { EventListFilters, HostBanner } from 'components';
import { getLoadErrorMessage } from 'utils/apiError';
import '../EventBanners.css';

/** One result on a Game Section page. */
export interface Listing {
    name: string;
    path: string;
    imageUrl: string;
    verified: boolean;
}

/** A row of chips. Picking several shows the results matching any of them. */
interface ChipFilter<Item> {
    options: string[];
    /** The chip a result falls under, or null if none. */
    optionOf: (listing: Item) => string | null;
}

interface SectionListProps<Item extends Listing> {
    listings: Item[];
    loading: boolean;
    error: unknown;
    wording: { loading: string; error: string; noMatch: string };
    /** Shown when there's nothing to list. Without it, the no-match wording is. */
    whenEmpty?: ReactNode;
    leagueTypeFilter?: ChipFilter<Item>;
    locationFilter?: ChipFilter<Item> & { label: string };
    /** Goes between the filters and the results. */
    aboveResults?: ReactNode;
    renderBanner: (listing: Item) => ReactNode;
}

const byName = (a: Listing, b: Listing) => a.name.localeCompare(b.name);
const verifiedFirst = (a: Listing, b: Listing) => Number(b.verified) - Number(a.verified);

const sorted = <Item extends Listing>(listings: Item[], sort: string) => {
    const copy = listings.slice();
    if (sort === 'az') return copy.sort(byName);
    if (sort === 'za') return copy.sort((a, b) => byName(b, a));
    return copy.sort(verifiedFirst);
};

const matches = <Item,>(filter: ChipFilter<Item> | undefined, selected: string[], listing: Item) => {
    if (!filter || selected.length === 0) return true;
    const option = filter.optionOf(listing);
    return option !== null && selected.includes(option);
};

const Message = ({ children }: { children: ReactNode }) => (
    <h2 className="eventSeparationTitle" style={{ fontSize: '2rem' }}>
        {children}
    </h2>
);

/** The sorting, filters and results every Game Section page shares, whatever state the results are in. */
export const SectionList = <Item extends Listing>({
    listings,
    loading,
    error,
    wording,
    whenEmpty,
    leagueTypeFilter,
    locationFilter,
    aboveResults,
    renderBanner,
}: SectionListProps<Item>) => {
    const [sort, setSort] = useState('featured');
    const [selectedLeagueTypes, setSelectedLeagueTypes] = useState<string[]>([]);
    const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
    const [verifiedOnly, setVerifiedOnly] = useState(false);

    const shownListings = sorted(
        listings.filter(
            (listing) =>
                matches(leagueTypeFilter, selectedLeagueTypes, listing) &&
                matches(locationFilter, selectedLocations, listing) &&
                (!verifiedOnly || listing.verified),
        ),
        sort,
    );

    const clearFilters = () => {
        setSelectedLeagueTypes([]);
        setSelectedLocations([]);
        setVerifiedOnly(false);
    };

    const results = () => {
        if (loading) return <Message>{wording.loading}</Message>;
        if (error) return <Message>{getLoadErrorMessage(error, wording.error)}</Message>;
        if (listings.length === 0 && whenEmpty) return <div className="eventBannerContainer">{whenEmpty}</div>;
        if (shownListings.length === 0) return <Message>{wording.noMatch}</Message>;
        return <div className="eventBannerContainer">{shownListings.map(renderBanner)}</div>;
    };

    return (
        <>
            <EventListFilters
                sort={sort}
                onSortChange={setSort}
                categoryOptions={leagueTypeFilter?.options}
                selectedCategories={selectedLeagueTypes}
                onCategoryChange={setSelectedLeagueTypes}
                regionOptions={locationFilter?.options}
                regionLabel={locationFilter?.label}
                selectedRegions={selectedLocations}
                onRegionChange={setSelectedLocations}
                verifiedOnly={verifiedOnly}
                onVerifiedChange={setVerifiedOnly}
                resultCount={shownListings.length}
                onClear={clearFilters}
            />

            {aboveResults}

            {results()}
        </>
    );
};

interface ListingBannerProps {
    listing: Listing;
    /** The line under the image. */
    detail?: string;
    buttonTitle?: string;
}

export const ListingBanner = ({ listing, detail, buttonTitle = 'More Info' }: ListingBannerProps) => (
    <HostBanner path={listing.path}>
        <HostBanner.Title path={listing.path} verified={listing.verified}>
            {listing.name}
        </HostBanner.Title>
        <HostBanner.Image path={listing.path} imgUrl={listing.imageUrl} alt={listing.name} />
        {detail !== undefined && <HostBanner.Region>{detail}</HostBanner.Region>}
        <HostBanner.Button title={buttonTitle} path={listing.path} />
    </HostBanner>
);
