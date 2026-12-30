import { act, fireEvent, screen, within } from '@testing-library/react';
import {
    click,
    next,
    openForm,
    openSaved,
    openStep,
    pick,
    saveBodies,
    savedTournament,
    setUpEventFormPage,
    stepTitle,
    type,
} from 'test/eventFormPage';
import {
    apiError,
    failNext,
    failSaves,
    haveDraft,
    holdSaves,
    imageChangesSent,
    imageUrl,
    offline,
    savedDraft,
    savesSent,
} from 'test/fakeEventApi';
import { applyCrop, crops, failToOpenPhoto, imageFile, openPhoto, pickFile, setUpImageFiles } from 'test/imageFiles';
import { passSeconds, settle } from 'test/settle';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();
setUpImageFiles();

const BANNER_FILE = 'Banner Image file';
const HEADER_FILE = 'Header Image file';
const BANNER_PATH = '/event-drafts/draft-1/images/banner';
const HEADER_PATH = '/event-drafts/draft-1/images/header';

const field = (label: string) => within(screen.getByRole('group', { name: `${label} (optional)` }));
const shown = (label: string) => field(label).queryByRole('img');
const bannerShown = () => shown('Banner Image');
const headerShown = () => shown('Header Image');

const upload = async (label: string, file: File) => {
    pickFile(label, file);
    await settle();
};
const uploadBanner = async (name: string) => {
    pickFile(BANNER_FILE, imageFile(name));
    openPhoto();
    await applyCrop();
    await settle();
};

const withImages = { ...savedTournament, bannerImg: imageUrl('old.png'), headerImg: imageUrl('wide.png') };
const openWithImages = (step: string) => {
    haveDraft('draft-1', withImages);
    return openForm(`?draft=draft-1&step=${step}`);
};

it('crops a Banner Image to a square, uploads it, replaces it and removes it', async () => {
    await openSaved('&step=details');
    expect(bannerShown()).not.toBeInTheDocument();

    pickFile(BANNER_FILE, imageFile('cup.png'));
    expect(screen.getByRole('dialog', { name: 'Crop your Banner Image' })).toBeInTheDocument();
    openPhoto();
    expect(screen.getByTestId('cropper')).not.toHaveClass('reactEasyCrop_CropAreaRound');
    await applyCrop();
    await settle();

    expect(crops()).toEqual([{ from: [100, 0, 800, 800], to: [0, 0, 512, 512] }]);
    expect(bannerShown()).toHaveAttribute('src', imageUrl('cup.png'));

    await uploadBanner('new.png');
    expect(bannerShown()).toHaveAttribute('src', imageUrl('new.png'));

    await click('button', 'Remove Banner Image');
    expect(bannerShown()).not.toBeInTheDocument();
    expect(field('Banner Image').getByText("uSync's default")).toBeVisible();
    expect(imageChangesSent()).toEqual([
        { path: BANNER_PATH, file: 'cup.png' },
        { path: BANNER_PATH, file: 'new.png' },
        { path: BANNER_PATH, file: null },
    ]);
});

it('uploads a Header Image as it is, and says when it is shown', async () => {
    await openSaved('&step=details');
    expect(screen.getByText(/Your header image is only shown while your account is verified\./)).toBeInTheDocument();

    await upload(HEADER_FILE, imageFile('wide.webp', 'image/webp'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(crops()).toEqual([]);
    expect(headerShown()).toHaveAttribute('src', imageUrl('wide.webp'));
    expect(bannerShown()).not.toBeInTheDocument();

    await click('button', 'Remove Header Image');
    expect(headerShown()).not.toBeInTheDocument();
});

it.each(['listed', 'hosted'])('has both images on a %s event', async (hosting) => {
    haveDraft('draft-1', { ...withImages, hosting: hosting === 'hosted' ? 'hosted' : 'listed' });
    await openForm('?draft=draft-1&step=details');
    expect(bannerShown()).toHaveAttribute('src', imageUrl('old.png'));
    expect(headerShown()).toHaveAttribute('src', imageUrl('wide.png'));
});

it('shows both images in Review, or that they are the default', async () => {
    await openWithImages('review');
    expect(screen.getByRole('img', { name: 'Your Banner Image' })).toHaveAttribute('src', imageUrl('old.png'));
    expect(screen.getByRole('img', { name: 'Your Header Image' })).toHaveAttribute('src', imageUrl('wide.png'));

    await openStep(/Details/);
    await click('button', 'Remove Banner Image');
    await openStep(/Review/);
    expect(screen.queryByRole('img', { name: 'Your Banner Image' })).not.toBeInTheDocument();
    expect(screen.getByText("uSync's default")).toBeInTheDocument();
});

it('creates the Draft Event with what was entered, and stays on the step', async () => {
    const page = await openForm();
    pick(/Listed on uSync/);
    type('Event name', 'Friday Cup');
    await openStep(/Details/);
    expect(savesSent()).toEqual([]);

    await upload(HEADER_FILE, imageFile('wide.png'));

    expect(savedDraft('draft-1')).toMatchObject({ name: 'Friday Cup', headerImg: imageUrl('wide.png') });
    expect(headerShown()).toHaveAttribute('src', imageUrl('wide.png'));
    expect(stepTitle()).toBe('Details');
    expect(page.address()).toMatch(/\?draft=draft-1&step=details$/);
});

it('never sends the image links with a save', async () => {
    await openWithImages('details');
    await uploadBanner('new.png');
    type('Description', 'Double elimination.');
    await passSeconds(5);
    await next();

    expect(saveBodies()).toEqual([{ description: 'Double elimination.' }]);
    expect(savedDraft('draft-1')).toMatchObject({ bannerImg: imageUrl('new.png'), headerImg: imageUrl('wide.png') });
});

describe('an image that is refused', () => {
    it.each([
        [
            'Banner Image',
            'one that is too big',
            imageFile('big.png', 'image/png', 5 * 1024 * 1024 + 1),
            /5MB or smaller/,
        ],
        ['Banner Image', 'a GIF', imageFile('fun.gif', 'image/gif'), /JPG, PNG, or WEBP/],
        [
            'Header Image',
            'one that is too big',
            imageFile('big.png', 'image/png', 5 * 1024 * 1024 + 1),
            /5MB or smaller/,
        ],
        ['Header Image', 'a GIF', imageFile('fun.gif', 'image/gif'), /JPG, PNG, or WEBP/],
    ])('says so without uploading it: %s, %s', async (label, _what, file, reason) => {
        await openWithImages('details');
        await upload(`${label} file`, file);

        expect(screen.getByRole('alert')).toHaveTextContent(reason);
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(imageChangesSent()).toEqual([]);
        expect(shown(label)).toBeInTheDocument();
    });

    it('says why moderation refused it and keeps the old one, until another is uploaded', async () => {
        await openWithImages('details');
        failNext('put', BANNER_PATH, apiError(422, 'This image is not allowed. Please upload another.'));
        await uploadBanner('rude.png');

        expect(screen.getByRole('alert')).toHaveTextContent('This image is not allowed. Please upload another.');
        expect(bannerShown()).toHaveAttribute('src', imageUrl('old.png'));

        await uploadBanner('nice.png');
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(bannerShown()).toHaveAttribute('src', imageUrl('nice.png'));
    });

    it("says when a file can't be opened as an image", async () => {
        await openWithImages('details');
        pickFile(BANNER_FILE, imageFile('not-really.png'));
        failToOpenPhoto();

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent(/couldn't open that image/);
        expect(bannerShown()).toHaveAttribute('src', imageUrl('old.png'));
    });

    it('says to come back later after too many uploads, as the limit is by the hour', async () => {
        await openWithImages('details');
        failNext('put', HEADER_PATH, apiError(429, 'Rate limit exceeded: 60 per 1 hour'));
        await upload(HEADER_FILE, imageFile('wide.png'));
        expect(screen.getByRole('alert')).toHaveTextContent(/too many images in the last hour/);
    });

    it('is still explained when the host comes back to the step', async () => {
        await openWithImages('details');
        const release = holdSaves();
        failNext('put', HEADER_PATH, apiError(422, 'This image is not allowed. Please upload another.'));
        await upload(HEADER_FILE, imageFile('rude.png'));
        await openStep(/Basics/);
        await act(async () => release());
        await settle();

        await openStep(/Details/);
        expect(screen.getByRole('alert')).toHaveTextContent('This image is not allowed.');
    });
});

it("doesn't upload when what's entered can't be saved first, and says so", async () => {
    await openForm('?step=details');
    failSaves(offline);
    await upload(HEADER_FILE, imageFile('wide.png'));

    expect(imageChangesSent()).toEqual([]);
    expect(field('Header Image').getByRole('alert')).toHaveTextContent(/latest changes have to be saved first/);
});

it('asks before leaving while an image is uploading, and takes one change at a time', async () => {
    await openWithImages('details');
    const release = holdSaves();
    await upload(HEADER_FILE, imageFile('wide.png'));
    expect(screen.getByText('Uploading…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replace Header Image' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove Header Image' })).toBeDisabled();

    fireEvent.click(screen.getByRole('link', { name: 'LANs' }));
    expect(screen.getByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
    await click('button', 'Keep editing');

    await act(async () => release());
    await settle();
    await click('link', 'LANs');
    expect(screen.getByText('Another page')).toBeInTheDocument();
});

it("can't be published without the image that's still uploading", async () => {
    await openWithImages('details');
    const release = holdSaves();
    await upload(HEADER_FILE, imageFile('new.png'));
    await openStep(/Review/);
    expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled();

    await act(async () => release());
    await settle();
    expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled();
    expect(screen.getByRole('img', { name: 'Your Header Image' })).toHaveAttribute('src', imageUrl('new.png'));
});
