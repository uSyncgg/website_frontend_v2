import type { ListingChanges, ListingToEdit } from 'services/events';
import hostStyles from '../Host.module.css';
import { AddressField } from '../EventForm/AddressField';
import { LanGameField, LastDayField, TeamSizeField } from '../EventForm/basicsFields';
import { isAsked } from '../EventForm/eventForm';
import { useHeldPick } from '../EventForm/heldPick';
import { VenueStart } from '../EventForm/StartFields';
import { endsAtOnceWarnings } from './endsAtOnce';
import { useListing } from './ListingContext';
import type { ListingEditor } from './listingEditors';
import { PLACE_FIELDS } from './listingForm';

const LanBasics = () => {
    const { form } = useListing();
    const holdMatch = useHeldPick();
    return (
        <>
            {isAsked(form, 'game') && <LanGameField />}
            {isAsked(form, 'teamSize') && <TeamSizeField />}
            <TextLocation />
            <AddressField onPick={holdMatch} />
            <VenueStart />
            <LastDayField hint="If it only runs for a day, pick the start date again." />
        </>
    );
};

/** Where an older LAN is held, which has no address to start the search with. */
const TextLocation = () => {
    const { listing } = useListing();
    if (listing.address || !listing.location) return null;
    return (
        <div>
            <span className={hostStyles.fieldLabel}>Location on your listing</span>
            <p className={hostStyles.muted}>{listing.location}. It stays until you save a new address.</p>
        </div>
    );
};

const lockedByBracket = ({ hasStaffBuiltBracket }: ListingToEdit) => {
    if (!hasStaffBuiltBracket) return {};
    const because = (words: string) => `uSync staff built a bracket for this LAN, so its ${words} can't change.`;
    return { game: because('game'), teamSize: because('team size') };
};

const DATE_AND_PLACE = ['startsAt', 'endDate', ...PLACE_FIELDS] as const;

const soldPassesWarnings = ({ paidPasses }: ListingToEdit, changes: ListingChanges): string[] => {
    if (paidPasses === 0 || !DATE_AND_PLACE.some((field) => field in changes)) return [];
    return [
        paidPasses === 1
            ? "1 pass sold. uSync won't tell the buyer, so contact them yourself."
            : `${paidPasses.toLocaleString('en-US')} passes sold. uSync won't tell buyers, so contact them yourself.`,
    ];
};

/** For LANs and conventions. */
export const LAN_EDITOR: ListingEditor = {
    Basics: LanBasics,
    lockedFields: lockedByBracket,
    warnings: (listing, form, changes) => [
        ...endsAtOnceWarnings(listing, form, changes),
        ...soldPassesWarnings(listing, changes),
    ],
};
