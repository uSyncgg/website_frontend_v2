import { teamSizeOf } from 'services/brackets';
import hostStyles from '../Host.module.css';
import { SignupFormEditor } from '../SignupFormEditor';
import styles from './EventForm.module.css';
import { useEventFields } from './EventFieldsContext';
import { useEventForm } from './EventFormContext';
import { hostedSettings, isAsked, MAX_DESCRIPTION_LENGTH } from './eventForm';
import type { Region, SkillLevel } from './eventForm';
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
import type { OwnEventImages } from './EventImages';
import { SummaryRow } from './SummaryRow';

export const DetailsStep = () => {
    const { form, changeImage } = useEventForm();
    return (
        <>
            <DescriptionField />
            <EventImages images={useDraftImages()} onChange={changeImage} />
            {isAsked(form, 'regions') && <MatchSettings />}
            {isAsked(form, 'signupForm') && <SignupFormField />}
        </>
    );
};

export const DescriptionField = () => {
    const { form, edit } = useEventFields();
    return (
        <TextAreaField
            field="description"
            label="Description"
            hint="Rules, schedule, side events, spectator prices or non-cash prizes."
            value={form.description}
            onChange={(description) => edit({ description })}
            maxLength={MAX_DESCRIPTION_LENGTH}
        />
    );
};

/** A Draft Event's images. */
const useDraftImages = (): OwnEventImages => {
    const { form, imageChanges } = useEventForm();
    return {
        banner: { url: form.bannerImg, change: imageChanges.banner },
        header: { url: form.headerImg, change: imageChanges.header },
    };
};

export const DetailsSummary = () => {
    const { form } = useEventFields();
    return (
        <>
            <SummaryRow label="Description">
                {form.description.trim() && <span className={styles.asTyped}>{form.description}</span>}
            </SummaryRow>
            <EventImagesSummary images={useDraftImages()} />
            {isAsked(form, 'regions') && <TournamentSummary />}
            {isAsked(form, 'signupForm') && <SignupFormSummary />}
        </>
    );
};

const SignupFormField = () => {
    const { form, edit } = useEventFields();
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
    const { form } = useEventFields();
    const { playerFields, questions } = hostedSettings(form).signupForm;
    const asked = questions.map(({ label }) => label.trim()).filter(Boolean);
    return <SummaryRow label="Sign-up form">{['Gamertag', ...playerFields, ...asked].join(', ')}</SummaryRow>;
};

type MatchSettingsProps = {
    skillsHint?: string;
    /** Off for a game whose titles and modes can't be picked here. */
    hasGamePicks?: boolean;
};

/** What a listed tournament is played on, by whom and how. */
export const MatchSettings = ({ skillsHint, hasGamePicks = true }: MatchSettingsProps) => {
    const { form, edit } = useEventFields();
    const game = useEventGame();
    return (
        <>
            <div className={hostStyles.fieldRow}>
                {hasGamePicks && (
                    <>
                        <GameTitleField game={game} />
                        <GameModeField game={game} isOptional />
                    </>
                )}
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
                hint={skillsHint}
                picked={form.skills}
                onChange={(skills) => edit({ skills })}
                options={SKILL_LEVELS.map((level) => ({ value: level, label: level }))}
                everything={{ label: 'All skill levels', picks: SKILL_LEVELS }}
            />
        </>
    );
};

const TournamentSummary = () => {
    const { form } = useEventFields();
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
