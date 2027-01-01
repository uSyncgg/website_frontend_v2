import { screen } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import { EditListedEventPage } from 'pages/Host/EditListing/EditListedEventPage';
import { EventDashboard } from 'pages/Host/EventDashboard';
import { ROUTE_PATHS } from 'routes/routePaths';
import type { ListingToEdit } from 'services/events';
import { click } from './eventFormPage';
import { haveListing } from './fakeEventApi';
import { renderPages } from './renderPages';
import { settleAll } from './settle';

// The page that edits a listed event, and the dashboard that leads to it. What a host does on it is as on the event
// form (test/eventFormPage), and needs the same two jest.mock lines.

/** What the page asks before a save that completes the event. */
export const ENDS_NOW =
    "This ends your event now. It will show as completed, and you won't be able to edit it any more.";
/** Why the API doesn't let the owner of a started event move its start. */
export const CANT_MOVE_START = 'This event has started, so only uSync can move its start. Contact uSync support.';
export const question = () => screen.queryByRole('dialog');

export const openAddress = async (address: string) => {
    const view = renderPages(
        <CurrentUserProvider>
            <Link to="/lans">LANs</Link>
            <Routes>
                <Route path={ROUTE_PATHS.editListedEvent} element={<EditListedEventPage />} />
                <Route path="/dashboard" element={<EventDashboard />} />
                <Route path="*" element={<p>Another page</p>} />
            </Routes>
        </CurrentUserProvider>,
        ['/', address],
    );
    await settleAll();
    return view;
};

export const openListing = async (listing: ListingToEdit) => {
    haveListing(listing);
    return openAddress(`/host/listed/${listing.id}/edit`);
};

export const save = async () => {
    await click('button', 'Save');
    await settleAll();
};

export const savedNotice = () => screen.queryByText(/Your changes are saved/);
