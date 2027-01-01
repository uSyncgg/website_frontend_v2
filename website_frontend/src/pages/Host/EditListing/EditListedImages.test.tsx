import { act, fireEvent, screen } from '@testing-library/react';
import { openListing, save, savedNotice } from 'test/editListingPage';
import { click, setUpEventFormPage, type } from 'test/eventFormPage';
import { apiError, failNext, holdSaves, imageChangesSent, imageUrl, listingSavesSent } from 'test/fakeEventApi';
import { crops, imageField, imageFile, pickFile, setUpImageFiles, uploadImage } from 'test/imageFiles';
import { listingToEdit } from 'test/ownListings';
import { settleAll } from 'test/settle';

// The images of a listed event change at once, while the rest of its edit page waits for Save (#387).

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();
setUpImageFiles();

const withImages = listingToEdit({ bannerImg: imageUrl('old.png'), headerImg: imageUrl('wide.png') });

it("shows the event's own images, and that they change at once", async () => {
    await openListing(withImages);

    expect(imageField('Banner Image').getByRole('img')).toHaveAttribute('src', imageUrl('old.png'));
    expect(imageField('Header Image').getByRole('img')).toHaveAttribute('src', imageUrl('wide.png'));
    expect(screen.getByText("Images change at once. You don't need to save them.")).toBeVisible();
});

it('replaces them without a save, cropping only the banner', async () => {
    await openListing(withImages);

    await uploadImage('Banner Image', 'new.png');
    await uploadImage('Header Image', 'wider.png');

    expect(crops()).toEqual([{ from: [100, 0, 800, 800], to: [0, 0, 512, 512] }]);
    expect(imageField('Banner Image').getByRole('img')).toHaveAttribute('src', imageUrl('new.png'));
    expect(imageField('Header Image').getByRole('img')).toHaveAttribute('src', imageUrl('wider.png'));
    expect(imageChangesSent()).toEqual([
        { path: '/events/cup/images/banner', file: 'new.png' },
        { path: '/events/cup/images/header', file: 'wider.png' },
    ]);
    expect(listingSavesSent()).toEqual([]);
});

it("removes one without a save, back to uSync's default", async () => {
    await openListing(withImages);

    await click('button', 'Remove Banner Image');
    await settleAll();

    expect(imageField('Banner Image').getByText("uSync's default")).toBeVisible();
    expect(imageChangesSent()).toEqual([{ path: '/events/cup/images/banner', file: null }]);
    expect(listingSavesSent()).toEqual([]);
    expect(screen.getByText('No changes yet.')).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'LANs' }));
    expect(screen.getByText('Another page')).toBeInTheDocument();
});

it('keeps what was typed, and never sends an image with a save', async () => {
    await openListing(withImages);
    type('Event name', 'Saturday Cup');

    await uploadImage('Banner Image', 'new.png');
    expect(screen.getByLabelText('Event name')).toHaveValue('Saturday Cup');
    expect(screen.getByText('Except for images, nothing changes on your listing until you save.')).toBeVisible();
    await save();

    expect(savedNotice()).toBeInTheDocument();
    expect(listingSavesSent()).toEqual([{ name: 'Saturday Cup' }]);
    expect(imageField('Banner Image').getByRole('img')).toHaveAttribute('src', imageUrl('new.png'));
});

it('waits for an image before saving, and asks before leaving it', async () => {
    await openListing(withImages);
    type('Event name', 'Saturday Cup');
    const release = holdSaves();
    await uploadImage('Header Image', 'wider.png');

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByText('You can save once your image is done.')).toBeVisible();
    fireEvent.click(screen.getByRole('link', { name: 'LANs' }));
    expect(screen.getByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
    await click('button', 'Keep editing');

    await act(async () => release());
    await settleAll();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
});

it.each([
    [false, /It's only shown while your account is verified\. It isn't now, so uSync's default shows instead\./],
    [true, /It's only shown while your account is verified\. JPG/],
])('says when the Header Image shows, to a host whose verification is %s', async (verified, note) => {
    await openListing({ ...withImages, verified });
    expect(screen.getByText(note)).toBeVisible();
});

it("says it's the event that isn't verified when it has no host, whose account would count", async () => {
    await openListing({ ...withImages, hasHost: false });
    expect(
        screen.getByText(
            /It's only shown while this event is verified\. It isn't now, so uSync's default shows instead\./,
        ),
    ).toBeVisible();
});

it.each([
    ['is refused', apiError(422, 'This image is not allowed. Please upload another.'), /This image is not allowed/],
    ['is one too many', apiError(429, 'Rate limit exceeded: 60 per 1 hour'), /too many images in the last hour/],
    ['comes too late', apiError(409, "This event is over, so it can't be changed."), /This event is over/],
    ['fails', apiError(500, 'Internal Server Error'), /Internal Server Error/],
])('says why when an upload %s, and leaves the image as it was', async (_how, error, reason) => {
    await openListing(withImages);
    failNext('put', '/events/cup/images/banner', error);

    await uploadImage('Banner Image', 'rude.png');

    expect(imageField('Banner Image').getByRole('alert')).toHaveTextContent(reason);
    expect(imageField('Banner Image').getByRole('img')).toHaveAttribute('src', imageUrl('old.png'));
});

it('says why a removal failed, and leaves the image as it was', async () => {
    await openListing(withImages);
    failNext('delete', '/events/cup/images/header', apiError(409, 'This event was cancelled.'));

    await click('button', 'Remove Header Image');
    await settleAll();

    expect(imageField('Header Image').getByRole('alert')).toHaveTextContent('This event was cancelled.');
    expect(imageField('Header Image').getByRole('img')).toHaveAttribute('src', imageUrl('wide.png'));
});

it('refuses a GIF without uploading it', async () => {
    await openListing(withImages);
    pickFile('Banner Image file', imageFile('fun.gif', 'image/gif'));

    expect(imageField('Banner Image').getByRole('alert')).toHaveTextContent(/JPG, PNG, or WEBP/);
    expect(imageChangesSent()).toEqual([]);
});
