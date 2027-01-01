import { fireEvent, screen, within } from '@testing-library/react';
import { settle, settleAll } from './settle';

// Picking and cropping image files. jsdom loads no images and draws nothing, so this stands in for
// both: every image is one 1000 x 800 photo, in a crop dialog 500 pixels wide.

const PHOTO = { width: 1000, height: 800 };

class CropArea {
    left = 0;
    top = 0;
    width = 500;
    height = 500;
}

class LoadedImage {
    onload: (() => void) | null = null;
    set src(_url: string) {
        // Not queueMicrotask, which fake timers hold back.
        void Promise.resolve().then(() => this.onload?.());
    }
}

type Drawn = { from: number[]; to: number[] };
let drawn: Drawn[];

const define = (target: object, name: string, value: unknown) => {
    const before = Object.getOwnPropertyDescriptor(target, name);
    Object.defineProperty(target, name, { configurable: true, writable: true, value });
    return () => {
        if (before) Object.defineProperty(target, name, before);
        else Reflect.deleteProperty(target, name);
    };
};

/** Lets the crop dialog work in jsdom. Call it at the top of the test file. */
export const setUpImageFiles = () => {
    let undo: (() => void)[];
    beforeEach(() => {
        drawn = [];
        undo = [
            define(URL, 'createObjectURL', () => 'blob:picked'),
            define(URL, 'revokeObjectURL', () => undefined),
            define(window, 'Image', LoadedImage),
            define(HTMLImageElement.prototype, 'naturalWidth', PHOTO.width),
            define(HTMLImageElement.prototype, 'naturalHeight', PHOTO.height),
            define(HTMLElement.prototype, 'getBoundingClientRect', () => new CropArea()),
            define(HTMLCanvasElement.prototype, 'getContext', () => ({
                drawImage: (_image: unknown, ...area: number[]) =>
                    drawn.push({ from: area.slice(0, 4), to: area.slice(4) }),
            })),
            define(HTMLCanvasElement.prototype, 'toBlob', (done: BlobCallback, type: string) =>
                done(new Blob(['cropped'], { type })),
            ),
        ];
    });
    afterEach(() => undo.forEach((restore) => restore()));
};

/** What was cut out of each photo, and the size it was drawn at: x, y, width, height. */
export const crops = (): Drawn[] => drawn;

export const imageFile = (name: string, type = 'image/png', size = 1000): File => {
    const file = new File(['photo'], name, { type });
    Object.defineProperty(file, 'size', { value: size });
    return file;
};

export const pickFile = (label: string, file: File) =>
    fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });

const cropPhoto = () => {
    const photo = screen.getByRole('dialog').querySelector('img');
    if (!photo) throw new Error('the crop dialog has no photo');
    return photo;
};

export const openPhoto = () => fireEvent.load(cropPhoto());

/** Takes the square the crop dialog starts with. */
export const applyCrop = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await settle();
};

/** The browser can't read the file as an image. */
export const failToOpenPhoto = () => fireEvent.error(cropPhoto());

type ImageLabel = 'Banner Image' | 'Header Image';

/** One image's field: its preview, buttons and problems. */
export const imageField = (label: ImageLabel) => within(screen.getByRole('group', { name: `${label} (optional)` }));

/** Picks a file for an image, cropping it if it's a banner, and waits for the upload to be answered. */
export const uploadImage = async (label: ImageLabel, name: string) => {
    pickFile(`${label} file`, imageFile(name));
    if (label === 'Banner Image') {
        openPhoto();
        await applyCrop();
    }
    await settleAll();
};
