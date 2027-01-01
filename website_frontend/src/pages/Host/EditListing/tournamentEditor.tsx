import { TOURNAMENT_GAME_KEY } from 'utils/hostEvents';
import { TeamSizeField, TournamentLastDay } from '../EventForm/basicsFields';
import { MatchSettings } from '../EventForm/DetailsStep';
import { OnlineStart } from '../EventForm/StartFields';
import { endsAtOnceWarnings } from './endsAtOnce';
import { FixedGame } from './FixedFact';
import { useListing } from './ListingContext';
import type { ListingEditor } from './listingEditors';
import { formerSkillLevels } from './listingForm';

const TournamentBasics = () => (
    <>
        <FixedGame />
        <TeamSizeField />
        <OnlineStart />
        <TournamentLastDay />
    </>
);

const TournamentDetails = () => {
    const { listing } = useListing();
    const former = formerSkillLevels(listing);
    return (
        <MatchSettings
            // The form only knows the titles and modes of the one game tournaments are posted for.
            hasGamePicks={listing.game === TOURNAMENT_GAME_KEY}
            skillsHint={
                former.length > 0
                    ? `Your listing says ${former.join(', ')}, which can't be picked any more. It stays until you pick from these.`
                    : undefined
            }
        />
    );
};

export const TOURNAMENT_EDITOR: ListingEditor = {
    Basics: TournamentBasics,
    Details: TournamentDetails,
    warnings: endsAtOnceWarnings,
};
