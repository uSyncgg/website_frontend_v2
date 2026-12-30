import { Link } from 'react-router';
import { rulesetsFor, teamSizeOf, useBracketMeta } from 'services/brackets';
import { eventFormUrl } from 'utils/eventFormUrl';
import { BEST_OF } from '../hostShared';
import hostStyles from '../Host.module.css';
import { RestrictionsEditor } from '../RestrictionsEditor';
import { RulesetHint } from '../RulesetHint';
import styles from './EventForm.module.css';
import { useEventForm } from './EventFormContext';
import { bestOfFor, gameOf, hostedSettings } from './eventForm';
import type { HostedSettings, OptionalNumber } from './eventForm';
import { ChoiceField, Field, FieldGroup, SelectField } from './fields';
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
import { SummaryRow } from './SummaryRow';

/** What a hosted event is played on and how. A listed one's is in its Details. */
export const FormatStep = () => {
    const { form, edit } = useEventForm();
    const unit = useUnit();
    return (
        <>
            <GamePicks />
            {form.eventType === 'tournament' && <PlatformField />}
            <FieldGroup field="restrictions" label="Restrictions (optional)">
                <RestrictionsEditor
                    restrictions={form.restrictions}
                    onChange={(restrictions) => edit({ restrictions })}
                />
            </FieldGroup>
            <BracketFormatField />
            <div className={hostStyles.fieldRow}>
                <div>
                    <BestOfField />
                    <FinalBestOf />
                </div>
                <OptionalNumberField
                    field="maxEntrants"
                    label={`Max ${unit}`}
                    whenOff={{ label: 'No cap', shown: 'No cap' }}
                    min={2}
                />
            </div>
            <MinEntrants unit={unit} />
            <NoShowTimer />
        </>
    );
};

export const FormatSummary = () => {
    const { form } = useEventForm();
    const game = useEventGame();
    const formats = useBracketMeta()?.formats;
    const unit = useUnit();
    const { format, finalBestOf, maxEntrants, minEntrants, noShowMinutes } = hostedSettings(form);
    const picked = formats?.find(({ key }) => key === format);
    const rulesets = rulesetsFor(game, form.gameTitle);
    const restrictions = form.restrictions.filter((restriction) => restriction.trim());
    const hasOtherFinals = picked?.hasFinal && finalBestOf.isOn;
    return (
        <>
            {game && game.titles.length > 0 && <GameTitleRow game={game} />}
            {game && game.modes.length > 0 && <GameModeRow game={game} />}
            {rulesets.length > 0 && (
                <SummaryRow label="Ruleset">{rulesets.find(({ key }) => key === form.ruleset)?.name}</SummaryRow>
            )}
            {form.eventType === 'tournament' && <PlatformRow />}
            <SummaryRow label="Restrictions">{restrictions.join(', ') || 'None'}</SummaryRow>
            <SummaryRow label="Format">{picked?.label ?? format}</SummaryRow>
            <SummaryRow label="Best of">
                {`${bestOfFor(form)}${hasOtherFinals ? ` (finals best of ${finalBestOf.text})` : ''}`}
            </SummaryRow>
            <SummaryRow label={`Max ${unit}`}>{maxEntrants.isOn ? maxEntrants.text : 'No cap'}</SummaryRow>
            <SummaryRow label={`Min ${unit}`}>{minEntrants.isOn ? minEntrants.text : 'None'}</SummaryRow>
            <SummaryRow label="No-show timer">
                {noShowMinutes.isOn ? noShowMinutes.text && `${noShowMinutes.text} minutes` : 'Off'}
            </SummaryRow>
        </>
    );
};

/** What enters it: players or teams. */
export const useUnit = (): string => {
    const { form } = useEventForm();
    return form.teamSize && teamSizeOf(form) === 1 ? 'players' : 'teams';
};

export const useHostedSettings = () => {
    const { form, edit } = useEventForm();
    return {
        settings: hostedSettings(form),
        editSettings: (changes: Partial<HostedSettings>) => edit({ hosted: { ...form.hosted, ...changes } }),
    };
};

const GamePicks = () => {
    const { form, edit, draftId } = useEventForm();
    const meta = useBracketMeta();
    const game = useEventGame();
    if (!gameOf(form)) {
        return (
            <p className={hostStyles.muted}>
                <Link to={eventFormUrl({ draftId, step: 'basics' })} className={hostStyles.externalLink}>
                    Pick the game in Basics
                </Link>{' '}
                to choose what's played.
            </p>
        );
    }
    if (!meta) return <p className={hostStyles.muted}>Loading games…</p>;
    const rulesets = rulesetsFor(game, form.gameTitle);
    return (
        <>
            {game && game.titles.length > 0 && <GameTitleField game={game} />}
            {game && game.modes.length > 0 && <GameModeField game={game} />}
            {rulesets.length > 0 && (
                <SelectField
                    field="ruleset"
                    label="Ruleset"
                    hint={<RulesetHint ruleset={rulesets.find(({ key }) => key === form.ruleset)} />}
                    value={form.ruleset}
                    onChange={(ruleset) => edit({ ruleset })}
                    placeholder="Choose a ruleset"
                    options={rulesets.map(({ key, name }) => ({ value: key, label: name }))}
                />
            )}
        </>
    );
};

const BracketFormatField = () => {
    const { settings, editSettings } = useHostedSettings();
    const formats = useBracketMeta()?.formats;
    if (!formats) return <p className={hostStyles.muted}>Loading formats…</p>;
    const pickFormat = (format: string) => {
        const hasFinal = formats.some(({ key, hasFinal: has }) => key === format && has);
        // Hidden without a final, so a problem with it couldn't be seen or fixed.
        editSettings({ format, ...(hasFinal ? {} : { finalBestOf: { ...settings.finalBestOf, isOn: false } }) });
    };
    return (
        <ChoiceField
            field="format"
            label="Format"
            value={settings.format}
            onChange={pickFormat}
            choices={formats.map(({ key, label, description }) => ({ value: key, label, description }))}
        />
    );
};

const FinalBestOf = () => {
    const { settings, editSettings } = useHostedSettings();
    const formats = useBracketMeta()?.formats;
    const { format, finalBestOf } = settings;
    if (!formats?.find(({ key }) => key === format)?.hasFinal) return null;
    const change = (changes: Partial<OptionalNumber>) => editSettings({ finalBestOf: { ...finalBestOf, ...changes } });
    return (
        <>
            <Switch
                label="Finals are a different best of"
                isOn={finalBestOf.isOn}
                onChange={(isOn) => change({ isOn })}
            />
            {finalBestOf.isOn && (
                <SelectField
                    field="finalBestOf"
                    label="Finals best of"
                    value={finalBestOf.text}
                    onChange={(text) => change({ text })}
                    placeholder="Choose a best of"
                    options={BEST_OF.map((count) => ({ value: String(count), label: `Finals: best of ${count}` }))}
                />
            )}
        </>
    );
};

const MinEntrants = ({ unit }: { unit: string }) => {
    const { settings, editSettings } = useHostedSettings();
    const { minEntrants } = settings;
    return (
        <div>
            <Switch
                label={`Set a minimum number of ${unit}`}
                isOn={minEntrants.isOn}
                onChange={(isOn) => editSettings({ minEntrants: { ...minEntrants, isOn } })}
            />
            {minEntrants.isOn && <OptionalNumberField field="minEntrants" label={`Minimum ${unit}`} min={2} />}
            <p className={hostStyles.fieldHint}>
                Players see this on the event page, so they know it needs at least this many to run.
            </p>
        </div>
    );
};

const NoShowTimer = () => {
    const { settings } = useHostedSettings();
    return (
        <OptionalNumberField
            field="noShowMinutes"
            label="No-show timer in minutes (optional)"
            hint={
                settings.noShowMinutes.isOn
                    ? 'Players can "Report No Show" this long after the event starts. You decide what happens next.'
                    : 'Players won\'t see a "Report No Show" button.'
            }
            whenOff={{ label: "Don't use a no-show timer", shown: 'Off' }}
            min={0}
        />
    );
};

type OptionalNumberFieldProps = {
    field: 'maxEntrants' | 'minEntrants' | 'noShowMinutes';
    label: string;
    hint?: string;
    min: number;
    /** The checkbox that turns it off, if it has one, and what the input shows then. */
    whenOff?: { label: string; shown: string };
};

const OptionalNumberField = ({ field, label, hint, min, whenOff }: OptionalNumberFieldProps) => {
    const { settings, editSettings } = useHostedSettings();
    const { isOn, text } = settings[field];
    const change = (changes: Partial<OptionalNumber>) => editSettings({ [field]: { isOn, text, ...changes } });
    return (
        <div>
            <Field field={field} label={label} hint={hint}>
                {(controlProps) => (
                    <input
                        {...controlProps}
                        type="number"
                        min={min}
                        step={1}
                        inputMode="numeric"
                        className={hostStyles.input}
                        value={isOn ? text : ''}
                        disabled={!isOn}
                        placeholder={isOn ? undefined : whenOff?.shown}
                        onChange={(event) => change({ text: event.target.value })}
                    />
                )}
            </Field>
            {whenOff && <Switch label={whenOff.label} isOn={!isOn} onChange={(isOff) => change({ isOn: !isOff })} />}
        </div>
    );
};

type SwitchProps = { label: string; isOn: boolean; onChange: (isOn: boolean) => void };

const Switch = ({ label, isOn, onChange }: SwitchProps) => (
    <label className={`${hostStyles.checkRow} ${styles.switch}`}>
        <input type="checkbox" checked={isOn} onChange={(event) => onChange(event.target.checked)} />
        {label}
    </label>
);
