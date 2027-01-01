import { fireEvent, screen, within } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import { EventDashboard } from 'pages/Host/EventDashboard';
import { EventFormPage } from 'pages/Host/EventForm/EventFormPage';
import type { SavedDraftFields } from 'services/eventDrafts';
import type { StepName } from 'utils/eventFormUrl';
import { inBrowserTimezone } from './browserTimezone';
import { haveDraft, savesSent } from './fakeEventApi';
import { renderPages } from './renderPages';
import { NEW_YORK, savedTournament } from './savedEvents';
import { settle, settleAll } from './settle';

// The event form's page and what a host does on it. A test file using this also needs the two
// jest.mock lines in fakeEventApi and fakeLogin.

export { inBrowserTimezone };
export { NEW_YORK, savedTournament } from './savedEvents';

/** Fake timers, and a browser in New York. Call it at the top of the test file. `now` is today's by default. */
export const setUpEventFormPage = ({ now }: { now?: Date } = {}) => {
    beforeEach(() => {
        jest.useFakeTimers();
        if (now) jest.setSystemTime(now);
        inBrowserTimezone(NEW_YORK);
    });
    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });
};

export const openForm = async (search = '') => {
    const view = renderPages(
        <CurrentUserProvider>
            <Link to="/lans">LANs</Link>
            <Routes>
                <Route path="/host/events/new" element={<EventFormPage />} />
                <Route path="/dashboard" element={<EventDashboard />} />
                <Route path="*" element={<p>Another page</p>} />
            </Routes>
        </CurrentUserProvider>,
        ['/', `/host/events/new${search}`],
    );
    // The account, then the Draft Event.
    await settle();
    await settle();
    await settle();
    return view;
};

export const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
export const pick = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }));
export const check = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }));
export const click = async (role: 'button' | 'link', name: string) => {
    fireEvent.click(screen.getByRole(role, { name }));
    await settle();
};
export const next = () => click('button', 'Next');
export const publish = async () => {
    await click('button', 'Publish');
    await settleAll();
};
export const stepLinks = () => screen.getByRole('navigation', { name: 'Steps' });
export const openStep = async (name: RegExp) => {
    fireEvent.click(within(stepLinks()).getByRole('link', { name }));
    await settle();
};
export const stepTitle = () => screen.getByRole('heading', { level: 2 }).textContent;
export const saveBodies = () => savesSent().map(({ body }) => body);

/** Opens a Draft Event at a step, with everything on the step loaded. */
export const openAt = async (step: StepName, form: SavedDraftFields) => {
    haveDraft('draft-1', form);
    const view = await openForm(`?draft=draft-1&step=${step}`);
    await settleAll();
    return view;
};
export const openSaved = (search = '') => {
    haveDraft('draft-1', savedTournament);
    return openForm(`?draft=draft-1${search}`);
};
