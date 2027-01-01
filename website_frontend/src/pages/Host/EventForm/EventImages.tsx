import { useId, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { ImageCropModal } from 'components/FormPFPUpload/ImageCropModal';
import type { EventImage } from 'services/eventDrafts';
import { ACCEPTED_IMAGE_TYPES, IMAGE_TYPES_LABEL, imageFileProblem } from 'utils/imageUpload';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { isChanging } from './eventFormSession';
import type { ImageChange } from './eventFormSession';
import { SummaryRow } from './SummaryRow';

/** The event's own images, each '' while uSync's default stands in, and how the latest change of each is going. */
export type OwnEventImages = Record<EventImage, { url: string; change: ImageChange }>;

type EventImagesProps = {
    images: OwnEventImages;
    /** Uploads the image, or removes it with null. */
    onChange: (image: EventImage, file: File | null) => Promise<void>;
    /** When the Header Image is shown. */
    headerNote?: string;
};

/** The event's Banner and Header Image. Each is uploaded or removed at once, not with the next save. */
export const EventImages = ({
    images,
    onChange,
    headerNote = 'Your header image is only shown while your account is verified.',
}: EventImagesProps) => (
    <>
        <ImageField
            {...images.banner}
            image="banner"
            onChange={onChange}
            hint="The square image shown wherever your event is listed. You can crop it after you pick it."
        />
        <ImageField
            {...images.header}
            image="header"
            onChange={onChange}
            hint={`The wide image across the top of your event's page. ${headerNote}`}
        />
    </>
);

export const EventImagesSummary = ({ images }: Pick<EventImagesProps, 'images'>) => (
    <>
        <ImageRow image="banner" {...images.banner} />
        <ImageRow image="header" {...images.header} />
    </>
);

const LABELS: Record<EventImage, string> = { banner: 'Banner Image', header: 'Header Image' };
const SHAPES: Record<EventImage, string> = { banner: styles.bannerImage, header: styles.headerImage };

type OneImage = { image: EventImage } & OwnEventImages[EventImage];

const ImageField = ({
    image,
    url,
    change,
    hint,
    onChange,
}: OneImage & Pick<EventImagesProps, 'onChange'> & { hint: string }) => {
    const [cropping, setCropping] = useState<File | null>(null);
    /** Why the last file picked can't be used, found before uploading it. */
    const [fileProblem, setFileProblem] = useState<string | null>(null);
    const input = useRef<HTMLInputElement>(null);
    const hintId = useId();
    const label = LABELS[image];
    const isBusy = isChanging(change);
    const problem = fileProblem ?? (change.state === 'failed' ? change.message : null);

    const pickFile = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const found = imageFileProblem(file);
        setFileProblem(found);
        if (!found && image === 'banner') setCropping(file);
        else if (!found) void onChange(image, file);
    };

    return (
        <fieldset className={styles.choices} aria-describedby={hintId}>
            <legend className={hostStyles.fieldLabel}>{label} (optional)</legend>
            <div className={styles.imageField}>
                <ImagePreview image={image} url={url} />
                <div className={hostStyles.btnRow}>
                    <button
                        type="button"
                        className={`${hostStyles.secondaryBtn} ${hostStyles.smallBtn}`}
                        disabled={isBusy}
                        onClick={() => input.current?.click()}
                    >
                        {url ? 'Replace' : 'Upload'} <span className={styles.srOnly}>{label}</span>
                    </button>
                    {url && (
                        <button
                            type="button"
                            className={`${hostStyles.ghostBtn} ${hostStyles.smallBtn}`}
                            disabled={isBusy}
                            onClick={() => {
                                setFileProblem(null);
                                void onChange(image, null);
                            }}
                        >
                            Remove <span className={styles.srOnly}>{label}</span>
                        </button>
                    )}
                </div>
                <input
                    ref={input}
                    type="file"
                    hidden
                    aria-label={`${label} file`}
                    accept={ACCEPTED_IMAGE_TYPES.join(',')}
                    // Emptied, so picking the same file again counts as a change.
                    onClick={(event) => {
                        event.currentTarget.value = '';
                    }}
                    onChange={pickFile}
                />
            </div>
            <p id={hintId} className={hostStyles.fieldHint}>
                {hint} {IMAGE_TYPES_LABEL}.
            </p>
            <p className={hostStyles.fieldHint} aria-live="polite">
                {changingText(change)}
            </p>
            {problem && (
                <p className={hostStyles.fieldError} role="alert">
                    {problem}
                </p>
            )}
            {cropping && (
                <ImageCropModal
                    file={cropping}
                    title={`Crop your ${label}`}
                    shape="rect"
                    onCancel={() => setCropping(null)}
                    onApply={(cropped: File) => {
                        setCropping(null);
                        void onChange(image, cropped);
                    }}
                    onError={() => {
                        setCropping(null);
                        setFileProblem("We couldn't open that image. Pick another JPG, PNG or WEBP.");
                    }}
                />
            )}
        </fieldset>
    );
};

const ImageRow = ({ image, url, change }: OneImage) => (
    <SummaryRow label={LABELS[image]}>{changingText(change) || <ImagePreview image={image} url={url} />}</SummaryRow>
);

const ImagePreview = ({ image, url }: { image: EventImage; url: string }) => (
    <div className={`${styles.imagePreview} ${SHAPES[image]}`}>
        {url ? <img src={url} alt={`Your ${LABELS[image]}`} /> : <span>uSync's default</span>}
    </div>
);

const changingText = ({ state }: ImageChange): string => {
    if (state === 'uploading') return 'Uploading…';
    return state === 'removing' ? 'Removing…' : '';
};
