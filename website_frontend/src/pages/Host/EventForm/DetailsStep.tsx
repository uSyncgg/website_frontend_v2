import { teamSizeOf } from 'services/brackets';
import hostStyles from '../Host.module.css';
import { SignupFormEditor } from '../SignupFormEditor';
import styles from './EventForm.module.css';
import { useEventForm } from './EventFormContext';
import { hostedSettings, MAX_DESCRIPTION_LENGTH } from './eventForm';
import type { EventForm, Region, SkillLevel } from './eventForm';
import { CheckboxField, FieldGroup, TextAreaField } from './fields';
import {
    BestOfField,
    GameModeField,
    GameModeRow,
    GameTitleField,
    GameTitleRow,
    PlatformField,
    PlatformRow,
    useEventGame,
} from './gameFields';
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
            {form.hosting === 'hosted' && <SignupFormField />}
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
            {form.hosting === 'hosted' && <SignupFormSummary />}
        </>
    );
};

const isListedTournament = ({ hosting, eventType }: EventForm): boolean =>
    hosting === 'listed' && eventType === 'tournament';

const SignupFormField = () => {
    const { form, edit } = useEventForm();
    return (
        <FieldGroup field="signupForm" label="Sign-up form">
            <SignupFormEditor
                signupForm={hostedSettings(form).signupForm}
                onChange={(signupForm) => edit({ hosted: { ...form.hosted, signupForm } })}
                note={teamSizeOf(form) > 1 && "A team's captain fills this in for the team."}
            />
        </FieldGroup>
    );
};

const SignupFormSummary = () => {
    const { form } = useEventForm();
    const { playerFields, questions } = hostedSettings(form).signupForm;
    const asked = questions.map(({ label }) => label.trim()).filter(Boolean);
    return <SummaryRow label="Sign-up form">{['Gamertag', ...playerFields, ...asked].join(', ')}</SummaryRow>;
};

const TournamentDetails = () => {
    const { form, edit } = useEventForm();
    const game = useEventGame();
    return (
        <>
            <div className={hostStyles.fieldRow}>
                <GameTitleField game={game} />
                <GameModeField game={game} isOptional />
                <BestOfField />
            </div>
            <CheckboxField
                field="regions"
                label="Regions"
                picked={form.regions}
                onChange={(regions) => edit({ regions })}
                options={REGIONS}
                everything={{ label: 'All regions', picks: ['ALL'] }}
            />
            <PlatformField />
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
    const game = useEventGame();
    const regions = form.regions.includes('ALL') ? ['All regions'] : form.regions.map((region) => REGION_NAMES[region]);
    return (
        <>
            <GameTitleRow game={game} />
            {form.gameMode && <GameModeRow game={game} />}
            <SummaryRow label="Best of">{form.bestOf}</SummaryRow>
            <SummaryRow label="Regions">{regions.join(', ')}</SummaryRow>
            <PlatformRow />
            <SummaryRow label="Skill levels">
                {SKILL_LEVELS.every((level) => form.skills.includes(level))
                    ? 'All skill levels'
                    : form.skills.join(', ')}
            </SummaryRow>
        </>
    );
};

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
