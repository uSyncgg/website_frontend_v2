import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import { EventBracket } from 'pages/Host/EventBracket';
import { EventEntrants } from 'pages/Host/EventEntrants';
import { EventQueue } from 'pages/Host/EventQueue';
import { EventOverview, ManageEvent } from 'pages/Host/ManageEvent';
import type { HostedEvent } from 'services/brackets';
import { hostedEvent } from './hostedEvent';
import { renderPages } from './renderPages';

// A hosted event's manage page, whichever way the test fakes the API.

// The event store outlives each test, so each one has its own event id.
let eventCount = 0;

/** A hosted event taking sign-ups, with an id no other test has. */
export const eventToManage = (overrides: Partial<HostedEvent> = {}): HostedEvent => {
    eventCount += 1;
    return hostedEvent({ id: `evt-manage-${eventCount}`, stage: 'registration', ...overrides });
};

export const openManagePage = async (event: HostedEvent, tab: '' | 'entrants' | 'bracket' | 'queue' = '') => {
    const view = renderPages(
        <CurrentUserProvider>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route index element={<EventOverview />} />
                    <Route path="entrants" element={<EventEntrants />} />
                    <Route path="bracket" element={<EventBracket />} />
                    <Route path="queue" element={<EventQueue />} />
                </Route>
                <Route path="/dashboard" element={<p>The dashboard</p>} />
            </Routes>
        </CurrentUserProvider>,
        [`/host/events/${event.id}${tab && `/${tab}`}`],
    );
    await screen.findByRole('heading', { level: 1, name: event.name });
    return view;
};
