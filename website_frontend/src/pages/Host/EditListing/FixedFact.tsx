import type { ReactNode } from 'react';
import { GAMES } from 'data/games';
import hostStyles from '../Host.module.css';
import { useListing } from './ListingContext';

/** Something about the event that its owner can only read here. */
export const FixedFact = ({ label, children }: { label: string; children: ReactNode }) => (
    <div>
        <span className={hostStyles.fieldLabel}>{label}</span>
        <p className={hostStyles.muted}>{children}</p>
    </div>
);

export const FixedGame = () => {
    const { listing } = useListing();
    const game = GAMES.find(({ bracketKey }) => bracketKey === listing.game);
    if (!game) throw new Error(`The site doesn't know the game ${listing.game}`);
    return <FixedFact label="Game">{game.name}. It can't be changed here.</FixedFact>;
};
