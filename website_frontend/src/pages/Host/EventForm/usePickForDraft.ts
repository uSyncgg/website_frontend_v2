import { pickDraftAddress } from 'services/eventDrafts';
import { addressProblem } from './AddressField';
import type { AddressProblem, PickMatch } from './AddressField';
import { useEventForm } from './EventFormContext';

const NOT_SAVED: AddressProblem = {
    message: "That match wasn't picked, because your latest changes couldn't be saved first. Pick it again.",
    isDown: false,
};

/** Keeps a match by saving it at once, creating the Draft Event if needed. */
export const usePickForDraft = (): PickMatch => {
    const { edit, withDraft, adopt } = useEventForm();
    return ({ reference }, address) =>
        withDraft(async (draftId) => {
            try {
                adopt(await pickDraftAddress(draftId, { address, reference }));
                // The API replaced what was entered by hand, but doesn't know of a city it was never sent.
                edit({ city: '', state: '' });
                return null;
            } catch (error) {
                return addressProblem(error);
            }
        }).catch(() => NOT_SAVED);
};
