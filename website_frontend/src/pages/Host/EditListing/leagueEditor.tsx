import type { ReactNode } from 'react';
import { GAMES } from 'data/games';
import type { ListingChanges, ListingToEdit } from 'services/events';
import { localStartIn } from 'utils/zonedTime';
import hostStyles from '../Host.module.css';
import { LastDayField } from '../EventForm/basicsFields';
import { CheckboxField, ChoiceField, TextField } from '../EventForm/fields';
import type { Choice } from '../EventForm/fields';
import { TimezoneField } from '../EventForm/TimezoneField';
import { ENDS_NOW } from './endsAtOnce';
import { useListing } from './ListingContext';
import type { ListingEditor } from './listingEditors';
import { leagueTimezone } from './listingForm';
import type { LeagueType, ListingForm, Season } from './listingForm';

// The API's limits (its schemas/leagues.py).
const MAX_TEAM_SIZE_LENGTH = 40;
const MAX_REGION_LENGTH = 100;

const SEASONS: { value: Season; label: string }[] = [
    { value: 'spring', label: 'Spring' },
    { value: 'summer', label: 'Summer' },
    { value: 'fall', label: 'Fall' },
    { value: 'winter', label: 'Winter' },
];

const LEAGUE_TYPES: Choice<LeagueType>[] = [
    { value: 'standard', label: 'Standard' },
    { value: 'high_school', label: 'High school' },
    { value: 'collegiate', label: 'Collegiate' },
];

const LeagueBasics = () => {
    const { listing, form, edit } = useListing();
    const game = GAMES.find(({ bracketKey }) => bracketKey === listing.game);
    return (
        <>
            <FixedFact label="Game">{game?.name ?? listing.game}. It can't be changed here.</FixedFact>
            {listing.leagueParentName && (
                <FixedFact label="League Parent">{listing.leagueParentName}. Only uSync staff can change it.</FixedFact>
            )}
            <ChoiceField
                field="leagueType"
                label="League type"
                value={form.leagueType}
                onChange={(leagueType) => edit({ leagueType })}
                choices={LEAGUE_TYPES}
            />
            <TextField
                field="region"
                label="Region"
                hint="Where players can be from, such as North America."
                value={form.region}
                onChange={(region) => edit({ region })}
                maxLength={MAX_REGION_LENGTH}
            />
            <TextField
                field="teamSize"
                label="Team size"
                hint="It can be more than one, such as 2v2 - 4v4."
                value={form.teamSize}
                onChange={(teamSize) => edit({ teamSize })}
                maxLength={MAX_TEAM_SIZE_LENGTH}
            />
            <WhenItRuns />
        </>
    );
};

const FixedFact = ({ label, children }: { label: string; children: ReactNode }) => (
    <div>
        <span className={hostStyles.fieldLabel}>{label}</span>
        <p className={hostStyles.muted}>{children}</p>
    </div>
);

const WhenItRuns = () => {
    const { listing, form, edit } = useListing();
    return (
        <>
            {listing.seasonText && (
                <p className={hostStyles.muted}>
                    {`Your listing says "${listing.seasonText}". Picking seasons or a start date replaces it.`}
                </p>
            )}
            <CheckboxField
                field="seasons"
                label="Seasons"
                hint="A league with seasons comes back each year. Without any, it needs a start date."
                picked={form.seasons}
                onChange={(seasons) => edit({ seasons })}
                options={SEASONS}
                everything={{ label: 'All year', picks: SEASONS.map(({ value }) => value) }}
            />
            {listing.betweenSeasons && (
                <p className={hostStyles.muted}>
                    Last season is over. To open the next one, add both its start date and its last day.
                </p>
            )}
            <TextField
                field="startDate"
                label="Start date"
                type="date"
                value={form.startDate}
                onChange={(startDate) => edit({ startDate })}
            />
            <LastDayField />
            <TimezoneField value={leagueTimezone(form)} onChange={(timezone) => edit({ timezone })} />
        </>
    );
};

/** A seasonal league never completes by itself, but one without seasons does once its dates are over. */
const leagueWarnings = (listing: ListingToEdit, form: ListingForm, changes: ListingChanges): string[] => {
    const changesWhenItRuns = ['seasons', 'startDate', 'endDate', 'timezone'].some((field) => field in changes);
    if (!changesWhenItRuns || isSeasonal(listing, changes)) return [];
    // What isn't sent stays, even last season's dates, which the form leaves out.
    const startDate = 'startDate' in changes ? changes.startDate : listing.startDate;
    if (!startDate) return [];
    const endDate = 'endDate' in changes ? changes.endDate : listing.endDate;
    const today = localStartIn(new Date().toISOString(), leagueTimezone(form)).date;
    return startDate <= today && (endDate ?? dayAfter(startDate)) < today ? [ENDS_NOW] : [];
};

const isSeasonal = (listing: ListingToEdit, changes: ListingChanges): boolean => {
    const seasons = changes.seasons ?? listing.seasons;
    return seasons.length > 0 || (listing.seasonText !== null && !changes.startDate);
};

const dayAfter = (day: string): string => {
    const next = new Date(`${day}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    return next.toISOString().slice(0, 10);
};

export const LEAGUE_EDITOR: ListingEditor = {
    Basics: LeagueBasics,
    // Another timezone would move the start too.
    lockedFields: ({ cantMoveStartReason }) => ({
        startDate: cantMoveStartReason ?? undefined,
        timezone: cantMoveStartReason ?? undefined,
    }),
    warnings: leagueWarnings,
};
