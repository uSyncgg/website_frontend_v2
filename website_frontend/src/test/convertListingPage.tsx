import { Link, Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import { ConvertListedEventPage } from 'pages/Host/ConvertListing/ConvertListedEventPage';
import { EventDashboard } from 'pages/Host/EventDashboard';
import { ROUTE_PATHS } from 'routes/routePaths';
import type { ConversionStart, ListingToEdit } from 'services/events';
import { WalletMenuBalances } from 'components/Wallet/WalletMenuBalances';
import { click } from './eventFormPage';
import { haveConvertible } from './fakeEventApi';
import { listingToEdit } from './ownListings';
import { renderPages } from './renderPages';
import { settleAll } from './settle';

// The page that converts a listed event to hosted, with the account menu's wallet. What a host does on it is as on the
// event form (test/eventFormPage), and needs the same two jest.mock lines.

/** What the form starts with for listingToEdit's tournament, unless told otherwise. */
export const conversionStart = (fields: Partial<ConversionStart> = {}): ConversionStart => ({
    hostProfile: 'hostpub',
    entryFeeCents: 500,
    teamSize: '4v4',
    gameTitle: 'black_ops_7',
    gameMode: 'hardpoint',
    bestOf: 5,
    platform: 'console_only',
    prizeCents: 100_000,
    prizeBasis: 'guaranteed',
    ...fields,
});

export const lanToConvert = listingToEdit({ id: 'lan', eventType: 'lan', name: 'Island LAN', game: 'halo' });
/** What a LAN's listing doesn't say is null. */
export const lanStart = conversionStart({
    entryFeeCents: 0,
    gameTitle: null,
    gameMode: null,
    bestOf: null,
    platform: null,
    prizeCents: null,
    prizeBasis: null,
});

export const openConvertAddress = async (address: string) => {
    const view = renderPages(
        <CurrentUserProvider>
            <Link to="/lans">LANs</Link>
            <WalletMenuBalances onNavigate={() => {}} />
            <Routes>
                <Route path={ROUTE_PATHS.convertListedEvent} element={<ConvertListedEventPage />} />
                <Route path="/dashboard" element={<EventDashboard />} />
                <Route path="*" element={<p>Another page</p>} />
            </Routes>
        </CurrentUserProvider>,
        ['/', address],
    );
    await settleAll();
    return view;
};

export const openConversion = async (
    { listing = listingToEdit(), start = conversionStart() }: { listing?: ListingToEdit; start?: ConversionStart } = {},
    step = '',
) => {
    haveConvertible(listing, start);
    return openConvertAddress(`/host/listed/${listing.id}/convert${step && `?step=${step}`}`);
};

export const convert = async () => {
    await click('button', 'Convert to Hosted');
    await settleAll();
};
