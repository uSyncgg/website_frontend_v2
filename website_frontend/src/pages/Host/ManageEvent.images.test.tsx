import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { CurrentUserProvider } from 'hooks';
import type { HostedEvent } from 'services/brackets';
import { click, setUpEventFormPage } from 'test/eventFormPage';
import { apiError, failNext, haveFullEvent, imageChangesSent, imageUrl } from 'test/fakeEventApi';
import { eventAdmin, hostedEvent } from 'test/hostedEvent';
import { crops, imageField, setUpImageFiles, uploadImage } from 'test/imageFiles';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import { EventOverview, ManageEvent } from './ManageEvent';

// A hosted event's Banner and Header Image change on its manage page (#387).

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();
setUpImageFiles();

// The event store outlives each test, so each one has its own event id.
let eventCount = 0;

const openManagePage = async (overrides: Partial<HostedEvent>) => {
    eventCount += 1;
    const id = `evt-images-${eventCount}`;
    haveFullEvent(
        hostedEvent({
            id,
            stage: 'registration',
            ownImages: { bannerImg: imageUrl('old.png'), headerImg: imageUrl('wide.png') },
            ...overrides,
        }),
    );
    renderPages(
        <CurrentUserProvider>
            <Routes>
                <Route path="/host/events/:eventId" element={<ManageEvent />}>
                    <Route index element={<EventOverview />} />
                </Route>
            </Routes>
        </CurrentUserProvider>,
        [`/host/events/${id}`],
    );
    await settleAll();
    expect(screen.getByRole('heading', { name: 'Money Cup' })).toBeInTheDocument();
    return id;
};

const imagesCard = () => screen.queryByRole('region', { name: 'Images' });

it('replaces and removes them at once', async () => {
    const id = await openManagePage({});
    expect(imageField('Header Image').getByRole('img')).toHaveAttribute('src', imageUrl('wide.png'));
    expect(screen.getByText("Images change at once. You don't need to save them.")).toBeVisible();

    await uploadImage('Banner Image', 'new.png');
    expect(crops()).toEqual([{ from: [100, 0, 800, 800], to: [0, 0, 512, 512] }]);
    expect(imageField('Banner Image').getByRole('img')).toHaveAttribute('src', imageUrl('new.png'));

    await click('button', 'Remove Header Image');
    await settleAll();
    expect(imageField('Header Image').getByText("uSync's default")).toBeVisible();
    expect(imageChangesSent()).toEqual([
        { path: `/events/${id}/images/banner`, file: 'new.png' },
        { path: `/events/${id}/images/header`, file: null },
    ]);
});

it("doesn't take uSync's defaults for the event's own", async () => {
    await openManagePage({ ownImages: { bannerImg: null, headerImg: null }, headerImgIsDefault: true });

    expect(imageField('Banner Image').queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload Banner Image' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Remove Banner Image' })).not.toBeInTheDocument();
});

it('keeps showing a new image when the event cannot be loaded again', async () => {
    const id = await openManagePage({});
    failNext('get', `/brackets/${id}`, apiError(500, 'Server error'));

    await uploadImage('Header Image', 'wider.png');

    expect(imageField('Header Image').getByRole('img')).toHaveAttribute('src', imageUrl('wider.png'));
    expect(imageField('Header Image').queryByRole('alert')).not.toBeInTheDocument();
});

it('says why an upload was refused, and leaves the image as it was', async () => {
    const id = await openManagePage({});
    failNext('put', `/events/${id}/images/banner`, apiError(422, 'This image is not allowed. Please upload another.'));

    await uploadImage('Banner Image', 'rude.png');

    expect(imageField('Banner Image').getByRole('alert')).toHaveTextContent('This image is not allowed.');
    expect(imageField('Banner Image').getByRole('img')).toHaveAttribute('src', imageUrl('old.png'));
});

const eventAdminOnly: Partial<HostedEvent> = { isEventOwner: false, admins: [eventAdmin('HostCo', 'accepted')] };

it.each([
    [
        'its unverified owner',
        {},
        /It's only shown while your account is verified\. It isn't now, so uSync's default shows instead\./,
    ],
    ['its verified owner', { verified: true }, /It's only shown while your account is verified\. JPG/],
    ['an event admin', eventAdminOnly, /It's only shown while the host's account is verified\. It isn't now/],
])('says when the Header Image shows, to %s', async (_who, overrides, note) => {
    await openManagePage(overrides);
    expect(screen.getByText(note)).toBeVisible();
});

it.each(['registration', 'seeding', 'live', 'complete'])('is there while the event is %s', async (stage) => {
    await openManagePage({ stage });
    expect(imagesCard()).toBeInTheDocument();
});

it.each<[string, Partial<HostedEvent>]>([
    ['a paid out event', { stage: 'paid_out' }],
    ['a cancelled event', { stage: 'cancelled' }],
    ["a listed LAN's bracket", { listedLan: true }],
])("isn't there for %s", async (_what, overrides) => {
    await openManagePage(overrides);
    expect(imagesCard()).not.toBeInTheDocument();
});
