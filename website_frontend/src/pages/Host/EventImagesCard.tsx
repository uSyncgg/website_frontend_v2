import { canChangeDetails, showOwnImages } from 'services/brackets';
import type { HostedEvent } from 'services/brackets';
import { PublishedEventImages, usePublishedImages } from './PublishedEventImages';
import { whose } from './useManagingRole';
import styles from './Host.module.css';

/** A hosted event's own images on its manage page, for as long as they can change. */
export const EventImagesCard = ({ event }: { event: HostedEvent }) => {
    const { changes, changeImage } = usePublishedImages(event.id, (changed) => showOwnImages(event.id, changed));
    if (!event.ownImages || !canChangeDetails(event)) return null;
    return (
        <section className={`${styles.card} ${styles.form}`} aria-label="Images">
            <h2 className={styles.sectionTitle}>Images</h2>
            <PublishedEventImages
                images={event.ownImages}
                changes={changes}
                onChange={changeImage}
                isVerified={event.verified}
                verifiedSubject={`${whose(event)} account`}
            />
        </section>
    );
};
