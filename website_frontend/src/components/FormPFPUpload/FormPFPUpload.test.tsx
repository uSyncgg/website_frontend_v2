import { fireEvent, render, screen } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import { applyCrop, crops, imageFile, openPhoto, pickFile, setUpImageFiles } from 'test/imageFiles';
import { settle } from 'test/settle';
import { FormPFPUpload } from './FormPFPUpload';

setUpImageFiles();

const LABEL = 'Profile Picture';

// jsdom has no DataTransfer, and only takes a real FileList for an input's files.
class FakeDataTransfer {
    files: File[] = [];
    items = { add: (file: File) => this.files.push(file) };
}

let filesDescriptor: PropertyDescriptor | undefined;
beforeEach(() => {
    Object.assign(window, { DataTransfer: FakeDataTransfer });
    filesDescriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files');
    Object.defineProperty(HTMLInputElement.prototype, 'files', { configurable: true, writable: true, value: null });
});
afterEach(() => {
    Reflect.deleteProperty(window, 'DataTransfer');
    if (filesDescriptor) Object.defineProperty(HTMLInputElement.prototype, 'files', filesDescriptor);
});

const SignUp = ({ onSubmit }: { onSubmit: (picture: File | undefined) => void }) => {
    const form = useForm<{ picture: ArrayLike<File> }>();
    return (
        <FormProvider {...form}>
            <form onSubmit={(event) => void form.handleSubmit(({ picture }) => onSubmit(picture?.[0]))(event)}>
                <FormPFPUpload
                    id="picture"
                    name="picture"
                    label={LABEL}
                    required={false}
                    currentUrl={null}
                    inputClassName=""
                    labelClassName=""
                    errorClassName=""
                    onFieldChange={undefined}
                />
                <button type="submit">Save</button>
            </form>
        </FormProvider>
    );
};

const submitted = async (onSubmit: jest.Mock) => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await settle();
    return onSubmit.mock.calls.at(-1)?.[0];
};

it('crops a profile picture to a square in a round frame, and submits what was cropped', async () => {
    const onSubmit = jest.fn();
    render(<SignUp onSubmit={onSubmit} />);

    pickFile(LABEL, imageFile('me.png'));
    expect(screen.getByRole('dialog', { name: 'Crop your photo' })).toBeInTheDocument();
    openPhoto();
    expect(screen.getByTestId('cropper')).toHaveClass('reactEasyCrop_CropAreaRound');
    await applyCrop();

    expect(crops()).toEqual([{ from: [100, 0, 800, 800], to: [0, 0, 512, 512] }]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const picture = await submitted(onSubmit);
    expect(picture).toMatchObject({ name: 'me.png', type: 'image/png', size: 'cropped'.length });
});

it('submits no picture when cropping is cancelled', async () => {
    const onSubmit = jest.fn();
    render(<SignUp onSubmit={onSubmit} />);

    pickFile(LABEL, imageFile('me.png'));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await submitted(onSubmit)).toBeUndefined();
});
