import { modesFor, useBracketMeta } from 'services/brackets';
import { PLATFORMS, TOURNAMENT_GAME, TOURNAMENT_GAME_KEY } from 'utils/hostEvents';
import { BEST_OF } from '../hostShared';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventForm } from './EventFormContext';
import { MAX_DESCRIPTION_LENGTH } from './eventForm';
import type { EventForm, Platform, Region, SkillLevel } from './eventForm';
import { CheckboxField, ChoiceField, SelectField, TextAreaField } from './fields';
import { EventImages, EventImagesSummary } from './EventImages';
import { SummaryRow } from './SummaryRow';

export const DetailsStep = () => {
    const { form, edit } = useEventForm();
    return (
        <>
            <TextAreaField
                field="description"
                label="Description"
                hint="Rules, schedule, side events, spectator prices or non-cash prizes."
                value={form.description}
                onChange={(description) => edit({ description })}
                maxLength={MAX_DESCRIPTION_LENGTH}
            />
            <EventImages />
            {isListedTournament(form) && <TournamentDetails />}
        </>
    );
};

export const DetailsSummary = () => {
    const { form } = useEventForm();
    return (
        <>
            <SummaryRow label="Description">
                {form.description.trim() && <span className={styles.asTyped}>{form.description}</span>}
            </SummaryRow>
            <EventImagesSummary />
            {isListedTournament(form) && <TournamentSummary />}
        </>
    );
};

const isListedTournament = ({ hosting, eventType }: EventForm): boolean =>
    hosting === 'listed' && eventType === 'tournament';

const useTournamentGame = () => useBracketMeta()?.games.find(({ key }) => key === TOURNAMENT_GAME_KEY);

const TournamentDetails = () => {
    const { form, edit } = useEventForm();
    const game = useTournamentGame();
    const modes = modesFor(game, form.gameTitle);
    // A mode the new title doesn't have would be refused.
    const pickTitle = (gameTitle: string) =>
        edit({
            gameTitle,
            gameMode: modesFor(game, gameTitle).some(({ key }) => key === form.gameMode) ? form.gameMode : '',
        });
    return (
        <>
            <div className={hostStyles.fieldRow}>
                <SelectField
                    field="gameTitle"
                    label={`Which ${TOURNAMENT_GAME} game`}
                    value={form.gameTitle}
                    onChange={pickTitle}
                    placeholder={game ? 'Choose a game' : 'Loading games…'}
                    options={(game?.titles ?? []).map(({ key, name }) => ({ value: key, label: name }))}
                />
                <SelectField
                    field="gameMode"
                    label="Game mode (optional)"
                    value={form.gameMode}
                    onChange={(gameMode) => edit({ gameMode })}
                    placeholder={game ? 'No mode picked' : 'Loading modes…'}
                    isOptional
                    options={modes.map(({ key, name }) => ({ value: key, label: name }))}
                />
                <SelectField
                    field="bestOf"
                    label="Matches are best of"
                    value={form.bestOf}
                    onChange={(bestOf) => edit({ bestOf })}
                    placeholder="Choose a best of"
                    options={BEST_OF.map((count) => ({ value: String(count), label: `Best of ${count}` }))}
                />
            </div>
            <CheckboxField
                field="regions"
                label="Regions"
                picked={form.regions}
                onChange={(regions) => edit({ regions })}
                options={REGIONS}
                everything={{ label: 'All regions', picks: ['ALL'] }}
            />
            <ChoiceField
                field="platform"
                label="Platform"
                hint="PC is allowed unless you pick console only."
                value={platformOf(form.platform)}
                onChange={(platform) => edit({ platform })}
                choices={PLATFORM_CHOICES}
            />
            <CheckboxField
                field="skills"
                label="Skill levels"
                picked={form.skills}
                onChange={(skills) => edit({ skills })}
                options={SKILL_LEVELS.map((level) => ({ value: level, label: level }))}
                everything={{ label: 'All skill levels', picks: SKILL_LEVELS }}
            />
        </>
    );
};

const TournamentSummary = () => {
    const { form } = useEventForm();
    const game = useTournamentGame();
    const title = game?.titles.find(({ key }) => key === form.gameTitle);
    const mode = game?.modes.find(({ key }) => key === form.gameMode);
    const regions = form.regions.includes('ALL') ? ['All regions'] : form.regions.map((region) => REGION_NAMES[region]);
    return (
        <>
            <SummaryRow label="Game title">{title?.name ?? form.gameTitle}</SummaryRow>
            {form.gameMode && <SummaryRow label="Game mode">{mode?.name ?? form.gameMode}</SummaryRow>}
            <SummaryRow label="Best of">{form.bestOf}</SummaryRow>
            <SummaryRow label="Regions">{regions.join(', ')}</SummaryRow>
            <SummaryRow label="Platform">{PLATFORMS[form.platform || DEFAULT_PLATFORM]}</SummaryRow>
            <SummaryRow label="Skill levels">
                {SKILL_LEVELS.every((level) => form.skills.includes(level))
                    ? 'All skill levels'
                    : form.skills.join(', ')}
            </SummaryRow>
        </>
    );
};

// What the API publishes when none is picked.
const DEFAULT_PLATFORM: Platform = 'pc_allowed';

const PLATFORM_CHOICES: { value: Platform; label: string }[] = [
    { value: 'pc_allowed', label: 'PC allowed' },
    { value: 'console_only', label: 'Console only' },
];

const platformOf = (saved: string): Platform | '' => PLATFORM_CHOICES.find(({ value }) => value === saved)?.value ?? '';

const REGION_NAMES: Record<Region, string> = {
    ALL: 'All regions',
    NA: 'North America',
    USA: 'United States',
    EU: 'Europe',
    UK: 'United Kingdom',
    APAC: 'Asia-Pacific',
    OCE: 'Oceania',
    SA: 'South America',
    ME: 'Middle East',
};
const PICKABLE_REGIONS: Region[] = ['NA', 'USA', 'EU', 'UK', 'APAC', 'OCE', 'SA', 'ME'];
const REGIONS = PICKABLE_REGIONS.map((region) => ({ value: region, label: REGION_NAMES[region] }));

const SKILL_LEVELS: SkillLevel[] = ['Novice', 'Amateur', 'Expert', 'Agent', 'Master', 'Challenger'];
