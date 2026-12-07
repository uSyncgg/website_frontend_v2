import { useMemo, useState } from 'react';
import { SeoData, HostBanner, NoEvents, LanMap, EventListFilters, AddYourEventButton, HostedEvents } from 'components';
import { useLanEvents } from 'hooks';
import { toLanMarkers } from 'data/lanMarkers';
import { buildEventPath } from 'utils/eventPaths';
import { getStateFromLocation } from 'utils/location';
import '../../EventBanners.css';
import { getLoadErrorMessage } from 'utils/apiError';

const GAME = 'Call of Duty';
const MAP_GAME = 'CoD';

const normalizeLan = (event) => ({
    name: event.name,
    path: buildEventPath('/lans', event.path),
    imgUrl: event.banner_img,
    alt: event.name,
    verified: !!event.verified,
    region: event.location,
    state: getStateFromLocation(event.location),
    buttonTitle: 'More Info',
});

const applyFiltersAndSort = (list, { selectedStates, verifiedOnly, sort }) => {
    let result = list.filter(
        (l) => (selectedStates.length === 0 || selectedStates.includes(l.state)) && (!verifiedOnly || l.verified),
    );

    if (sort === 'az') {
        result = result.slice().sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'za') {
        result = result.slice().sort((a, b) => b.name.localeCompare(a.name));
    } else {
        result = result.slice().sort((a, b) => (b.verified ? 1 : 0) - (a.verified ? 1 : 0));
    }

    return result;
};

const LanBanner = ({ lan }) => (
    <HostBanner path={lan.path}>
        <HostBanner.Title path={lan.path} verified={lan.verified}>
            {lan.name}
        </HostBanner.Title>
        <HostBanner.Image path={lan.path} imgUrl={lan.imgUrl} alt={lan.alt} />
        <HostBanner.Region>{lan.region}</HostBanner.Region>
        <HostBanner.Button title={lan.buttonTitle} path={lan.path} />
    </HostBanner>
);

export const CodLans = () => {
    const { data, loading, error } = useLanEvents(GAME);

    const [sort, setSort] = useState('featured');
    const [selectedStates, setSelectedStates] = useState([]);
    const [verifiedOnly, setVerifiedOnly] = useState(false);

    const allLans = useMemo(() => (data || []).map(normalizeLan), [data]);
    const markers = useMemo(() => toLanMarkers(data, GAME), [data]);

    const stateOptions = useMemo(() => Array.from(new Set(allLans.map((l) => l.state))).sort(), [allLans]);

    const filteredLans = useMemo(
        () => applyFiltersAndSort(allLans, { selectedStates, verifiedOnly, sort }),
        [allLans, sort, selectedStates, verifiedOnly],
    );

    const clearFilters = () => {
        setSelectedStates([]);
        setVerifiedOnly(false);
    };

    return (
        <div className="standardContainer minorBottomSpace">
            <SeoData
                title={'Call of Duty LANs'}
                description={
                    'Call of Duty LAN tournaments near you. Find the closest Call of Duty LANs to where you live and work. Every LAN going on near you.'
                }
                canonicalPath={'/games/call-of-duty/lans'}
            />

            <div className="lanMapContainer">
                <LanMap markers={markers} game={MAP_GAME} />
            </div>

            <HostedEvents />

            <EventListFilters
                sort={sort}
                onSortChange={setSort}
                regionOptions={stateOptions}
                regionLabel="State"
                selectedRegions={selectedStates}
                onRegionChange={setSelectedStates}
                verifiedOnly={verifiedOnly}
                onVerifiedChange={setVerifiedOnly}
                resultCount={filteredLans.length}
                onClear={clearFilters}
            />

            <AddYourEventButton />

            {loading ? (
                <h2 className="eventSeparationTitle" style={{ fontSize: '2rem' }}>
                    Loading LANs...
                </h2>
            ) : error ? (
                <h2 className="eventSeparationTitle" style={{ fontSize: '2rem' }}>
                    {getLoadErrorMessage(error, 'Unable to load LANs right now.')}
                </h2>
            ) : allLans.length === 0 ? (
                <div className="eventBannerContainer">
                    <NoEvents pageType={'LANs'} />
                </div>
            ) : filteredLans.length === 0 ? (
                <h2 className="eventSeparationTitle" style={{ fontSize: '2rem' }}>
                    No results match your filters.
                </h2>
            ) : (
                <div className="eventBannerContainer">
                    {filteredLans.map((lan) => (
                        <LanBanner key={lan.path} lan={lan} />
                    ))}
                </div>
            )}
        </div>
    );
};
