import { useState } from 'react';
import type { PickedDivisions } from 'services/claimReview';

type PickedDivisionsState = {
    isLeftOut: (id: string) => boolean;
    toggle: (id: string) => void;
    /** What to send for the divisions that were shown. Null if there are none to pick. */
    pickedOf: (ids: string[]) => PickedDivisions | null;
};

/** Which of a League Parent's divisions a review covers too: every one, unless it's left out. */
export const usePickedDivisions = (): PickedDivisionsState => {
    // Not the ticked ones, so a division that's new when the list reloads comes ticked too.
    const [leftOut, setLeftOut] = useState<ReadonlySet<string>>(new Set());
    const isLeftOut = (id: string) => leftOut.has(id);
    return {
        isLeftOut,
        toggle: (id) =>
            setLeftOut((before) => {
                const after = new Set(before);
                if (!after.delete(id)) after.add(id);
                return after;
            }),
        pickedOf: (ids) =>
            ids.length === 0 ? null : { included: ids.filter((id) => !isLeftOut(id)), leftOut: ids.filter(isLeftOut) },
    };
};
