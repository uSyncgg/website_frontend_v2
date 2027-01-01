import type { ApiSchema } from 'types/api';
import type { PickMatch } from './AddressField';
import { useEventFields } from './EventFieldsContext';
import { pickedMatch } from './eventForm';
import type { EventForm } from './eventForm';

// A published event's address: the match it has, and one picked but only sent once its host saves. A Draft
// Event's pick is saved at once instead (usePickForDraft).

/** Keeps a match in the form until it's saved. For AddressField. */
export const useHeldPick = (): PickMatch => {
    const { edit } = useEventFields();
    return async ({ reference, address, exact, timezone }, searchedFor) => {
        edit({
            addressPick: { address: searchedFor, match: { address, exact, timezone }, reference },
            city: '',
            state: '',
        });
        return null;
    };
};

/** The new address to send, or null while none is picked. */
export const heldPick = (form: EventForm): ApiSchema<'AddressPickIn'> | null =>
    form.addressPick?.reference && pickedMatch(form)
        ? { address: form.addressPick.address, reference: form.addressPick.reference }
        : null;

/** The match an event has already, for its form to start with. Null if its place was entered by hand or is text. */
export const publishedPick = ({
    address,
    matchedAddress,
    timezone,
}: {
    address: string | null;
    matchedAddress: string | null;
    timezone: string | null;
}): EventForm['addressPick'] =>
    address && matchedAddress && timezone
        ? { address, match: { address: matchedAddress, exact: null, timezone }, reference: null }
        : null;
