import { TextAreaField } from '../EventForm/fields';
import { useListing } from './ListingContext';

// Bullets uSync staff wrote, which stand in for what the host fills in. They can be edited or removed where a
// listing has them, but a host can't start any, except a league's fee.

// The API's: up to 20 bullets of 300 characters, and the line breaks between them.
const MAX_LENGTH = 20 * 301;

export const DetailBullets = () => {
    const { listing, form, edit } = useListing();
    if (listing.details.length === 0) return null;
    return (
        <TextAreaField
            field="details"
            label="Detail bullets"
            hint="Shown instead of your description. One bullet on each line. Remove them all to show your description."
            value={form.details}
            onChange={(details) => edit({ details })}
            maxLength={MAX_LENGTH}
        />
    );
};

export const FeeBullets = () => {
    const { listing, form, edit } = useListing();
    // Every league needs one, as its page shows no other fee. An older one can be without.
    const isLeague = listing.eventType === 'league';
    if (listing.feeDetails.length === 0 && !isLeague) return null;
    return (
        <TextAreaField
            field="feeDetails"
            label="Fee bullets"
            hint={
                isLeague
                    ? 'Shown instead of your entry fee and prize. One bullet on each line. A league needs at least one.'
                    : "Shown instead of your entry fee and prize. One bullet on each line. Without any, you need to say if it's free or paid."
            }
            value={form.feeDetails}
            onChange={(feeDetails) => edit({ feeDetails })}
            maxLength={MAX_LENGTH}
        />
    );
};
