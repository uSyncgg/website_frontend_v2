import { createContext, useCallback, useContext, useEffect, useId, useState } from 'react';
import type { ReactNode } from 'react';
import { LeaveGuard } from './EventForm/LeaveGuard';

const UnsavedCardsContext = createContext<Set<string> | null>(null);

/** Asks before leaving while any card in it has unsaved edits. They share a guard, as a page can only have one. */
export const UnsavedCards = ({ children }: { children: ReactNode }) => {
    const [unsaved] = useState(() => new Set<string>());
    const hasUnsavedEdits = useCallback(() => unsaved.size > 0, [unsaved]);
    return (
        <UnsavedCardsContext.Provider value={unsaved}>
            <LeaveGuard hasUnsavedEdits={hasUnsavedEdits} />
            {children}
        </UnsavedCardsContext.Provider>
    );
};

/** Says whether this card has unsaved edits, to the UnsavedCards around it. */
export const useUnsavedCard = (hasUnsavedEdits: boolean) => {
    const unsaved = useContext(UnsavedCardsContext);
    if (!unsaved) throw new Error('useUnsavedCard needs UnsavedCards around it');
    const card = useId();
    useEffect(() => {
        if (!hasUnsavedEdits) return undefined;
        unsaved.add(card);
        return () => {
            unsaved.delete(card);
        };
    }, [unsaved, card, hasUnsavedEdits]);
};
