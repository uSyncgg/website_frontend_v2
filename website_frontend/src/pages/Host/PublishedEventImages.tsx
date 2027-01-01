import { useState } from 'react';
import type { EventImage, OwnImages } from 'services/eventDrafts';
import { removeEventImage, uploadEventImage } from 'services/events';
import { EventImages } from './EventForm/EventImages';
import { isChanging, whyImageNotChanged } from './EventForm/eventFormSession';
import type { ImageChange } from './EventForm/eventFormSession';
import styles from './Host.module.css';

type ImageChanges = Record<EventImage, ImageChange>;

/**
 * Uploads or removes a published event's images, each at once.
 *
 * `onChanged` gets only the image that changed: the answer about one can arrive after a later answer about the other.
 */
export const usePublishedImages = (eventId: string, onChanged: (changed: Partial<OwnImages>) => void) => {
    const [changes, setChanges] = useState<ImageChanges>({ banner: { state: 'idle' }, header: { state: 'idle' } });

    const changeImage = async (image: EventImage, file: File | null): Promise<void> => {
        const setChange = (change: ImageChange) => setChanges((before) => ({ ...before, [image]: change }));
        setChange({ state: file ? 'uploading' : 'removing' });
        try {
            const own = await (file ? uploadEventImage(eventId, image, file) : removeEventImage(eventId, image));
            onChanged(image === 'banner' ? { bannerImg: own.bannerImg } : { headerImg: own.headerImg });
            setChange({ state: 'idle' });
        } catch (error) {
            setChange({ state: 'failed', message: whyImageNotChanged(error, file !== null) });
        }
    };

    return { changes, changeImage, isChangingAny: Object.values(changes).some(isChanging) };
};

type PublishedEventImagesProps = {
    images: OwnImages;
    changes: ImageChanges;
    onChange: (image: EventImage, file: File | null) => Promise<void>;
    isVerified: boolean;
    /** Whose verification decides if the Header Image shows, such as "your account". */
    verifiedSubject: string;
};

/** A published event's own images, to replace or remove. */
export const PublishedEventImages = ({
    images,
    changes,
    onChange,
    isVerified,
    verifiedSubject,
}: PublishedEventImagesProps) => (
    <>
        <p className={styles.muted}>Images change at once. You don't need to save them.</p>
        <EventImages
            images={{
                banner: { url: images.bannerImg ?? '', change: changes.banner },
                header: { url: images.headerImg ?? '', change: changes.header },
            }}
            onChange={onChange}
            headerNote={headerNote(isVerified, verifiedSubject)}
        />
    </>
);

const headerNote = (isVerified: boolean, verifiedSubject: string): string => {
    const rule = `It's only shown while ${verifiedSubject} is verified.`;
    return isVerified ? rule : `${rule} It isn't now, so uSync's default shows instead.`;
};
