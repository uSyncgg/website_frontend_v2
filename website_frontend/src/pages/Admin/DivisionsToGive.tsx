import { useId, useState } from 'react';
import { Link } from 'react-router';
import { claimsTabUrl } from 'routes/routePaths';
import type { ClaimedDivision, PickedDivisions } from 'services/claimReview';
import styles from './AdminAnalytics.module.css';
import claimStyles from './ClaimsTab.module.css';

type DivisionsToGiveState = {
    withoutOwner: ClaimedDivision[];
    withOwner: ClaimedDivision[];
    isLeftOut: (division: ClaimedDivision) => boolean;
    toggle: (division: ClaimedDivision) => void;
    /** What to approve with. Null if there are none to pick. */
    picked: PickedDivisions | null;
};

const idOf = ({ listing }: ClaimedDivision) => listing.eventId;

/** Which of a League Parent's divisions its claimant gets too: each without an owner, unless it's left out. */
export const useDivisionsToGive = (divisions: ClaimedDivision[]): DivisionsToGiveState => {
    // Not the ticked ones, so a division that's new when the list reloads comes ticked too.
    const [leftOut, setLeftOut] = useState<ReadonlySet<string>>(new Set());
    const isLeftOut = (division: ClaimedDivision) => leftOut.has(idOf(division));
    const withoutOwner = divisions.filter(({ hasOwner }) => !hasOwner);
    return {
        withoutOwner,
        withOwner: divisions.filter(({ hasOwner }) => hasOwner),
        isLeftOut,
        toggle: (division) =>
            setLeftOut((before) => {
                const after = new Set(before);
                if (!after.delete(idOf(division))) after.add(idOf(division));
                return after;
            }),
        picked:
            withoutOwner.length === 0
                ? null
                : {
                      included: withoutOwner.filter((division) => !isLeftOut(division)).map(idOf),
                      leftOut: withoutOwner.filter(isLeftOut).map(idOf),
                  },
    };
};

/** Nothing for a claim on anything but a League Parent with divisions. */
export const DivisionsToGive = ({ divisions }: { divisions: DivisionsToGiveState }) => {
    const { withoutOwner, withOwner, isLeftOut, toggle } = divisions;
    return (
        <>
            {withoutOwner.length > 0 && (
                <fieldset className={claimStyles.divisions}>
                    <legend>Divisions this host gets too</legend>
                    <ul>
                        {withoutOwner.map((division) => (
                            <DivisionToGive
                                key={idOf(division)}
                                division={division}
                                isIncluded={!isLeftOut(division)}
                                onToggle={() => toggle(division)}
                            />
                        ))}
                    </ul>
                </fieldset>
            )}
            {withOwner.length > 0 && (
                <p className={styles.cardSubtitle}>
                    Already owned, and staying with their owner:{' '}
                    {withOwner.map(({ listing }) => listing.name).join(', ')}.
                </p>
            )}
        </>
    );
};

type DivisionToGiveProps = { division: ClaimedDivision; isIncluded: boolean; onToggle: () => void };

const DivisionToGive = ({ division, isIncluded, onToggle }: DivisionToGiveProps) => {
    const notesId = useId();
    const { listing, claimedByOthers, losesBadge, losesHeaderImage } = division;
    return (
        <li>
            <label>
                <input type="checkbox" checked={isIncluded} onChange={onToggle} aria-describedby={notesId} />{' '}
                {listing.name}
            </label>
            <div id={notesId}>
                {claimedByOthers && (
                    <p>
                        Another host has a claim waiting on this one
                        {isIncluded && ', which will be rejected'}.{' '}
                        {/* In a new tab, so the divisions picked here stay picked. */}
                        <Link to={claimsTabUrl(listing.eventId)} target="_blank">
                            See the claims on {listing.name}
                        </Link>
                    </p>
                )}
                {isIncluded && losesBadge && (
                    <p className={claimStyles.warning}>
                        This host isn't verified, so {listing.name} will lose its Verified badge
                        {losesHeaderImage && ' and its own Header Image'}.
                    </p>
                )}
            </div>
        </li>
    );
};
