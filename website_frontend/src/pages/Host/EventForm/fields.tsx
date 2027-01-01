import type { ReactNode } from 'react';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventFields } from './EventFieldsContext';
import { hostedMoneyWarnings } from './eventFormMoney';
import type { FieldName } from './savedFields';

const fieldId = (field: FieldName): string => `event-${field}`;

const problemId = (field: FieldName) => `${fieldId(field)}-problem`;

/** Moves to a field's input. False if it isn't on the step, or can't be changed. */
export const focusField = (field: string): boolean => {
    const input = [...document.querySelectorAll<HTMLElement>('[data-fields]')].find(({ dataset }) =>
        dataset.fields?.split(' ').includes(field),
    );
    input?.focus();
    return input !== undefined && document.activeElement === input;
};

type ControlProps = {
    id: string;
    'data-fields': string;
    'aria-invalid': boolean;
    'aria-describedby': string | undefined;
    disabled: boolean;
};

/**
 * Why each of the fields couldn't be saved, won't do or can't be changed, and what their inputs need to point to
 * it. Pass every field the API may refuse for what the host typed there.
 */
export const useFieldProblem = (...fields: [FieldName, ...FieldName[]]) => {
    const { form, problems, locked } = useEventFields();
    const warnings: Partial<Record<FieldName, string>> = hostedMoneyWarnings(form);
    const reason = fields.map((field) => problems[field]?.reason ?? warnings[field]).find(Boolean);
    const lockedBecause = fields.map((field) => locked[field]).find(Boolean);
    const explanation = reason ?? lockedBecause;
    const [first] = fields;
    const controlProps: ControlProps = {
        id: fieldId(first),
        'data-fields': fields.join(' '),
        'aria-invalid': !!reason,
        'aria-describedby': explanation ? problemId(first) : undefined,
        disabled: !!lockedBecause,
    };
    return {
        controlProps,
        problem: explanation ? (
            <p id={problemId(first)} className={reason ? hostStyles.fieldError : hostStyles.fieldHint}>
                {explanation}
            </p>
        ) : null,
    };
};

type FieldProps = { field: FieldName; label: string; hint?: ReactNode };

/** One labelled input. `children` gets the props its input needs. */
export const Field = ({
    field,
    label,
    hint,
    children,
}: FieldProps & { children: (props: ControlProps) => ReactNode }) => {
    const { controlProps, problem } = useFieldProblem(field);
    return (
        <div className={hostStyles.field}>
            <label htmlFor={controlProps.id}>{label}</label>
            {children(controlProps)}
            {hint && <p className={hostStyles.fieldHint}>{hint}</p>}
            {problem}
        </div>
    );
};

/** Several inputs that are one field together. A link to the field leads to the group. */
export const FieldGroup = ({ field, label, hint, children }: FieldProps & { children: ReactNode }) => {
    const { controlProps, problem } = useFieldProblem(field);
    const { id, 'data-fields': dataFields, 'aria-describedby': describedBy } = controlProps;
    return (
        <fieldset
            id={id}
            data-fields={dataFields}
            tabIndex={-1}
            className={`${styles.choices} ${styles.fieldGroup}`}
            aria-describedby={describedBy}
        >
            <legend className={hostStyles.fieldLabel}>{label}</legend>
            {hint && <p className={hostStyles.fieldHint}>{hint}</p>}
            {children}
            {problem}
        </fieldset>
    );
};

type TextFieldProps = FieldProps & {
    value: string;
    onChange: (value: string) => void;
    type?: 'text' | 'url' | 'date';
    inputMode?: 'decimal' | 'numeric';
    placeholder?: string;
    maxLength?: number;
};

export const TextField = ({
    value,
    onChange,
    type = 'text',
    inputMode,
    placeholder,
    maxLength,
    ...field
}: TextFieldProps) => (
    <Field {...field}>
        {(controlProps) => (
            <input
                {...controlProps}
                type={type}
                inputMode={inputMode}
                className={hostStyles.input}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                maxLength={maxLength}
            />
        )}
    </Field>
);

type TextAreaFieldProps = FieldProps & { value: string; onChange: (value: string) => void; maxLength: number };

/** Longer text, with how much of its limit is used. */
export const TextAreaField = ({ value, onChange, maxLength, hint, ...field }: TextAreaFieldProps) => (
    <Field
        {...field}
        hint={
            <>
                {hint} {value.length.toLocaleString('en-US')} of {maxLength.toLocaleString('en-US')} characters
            </>
        }
    >
        {(controlProps) => (
            <textarea
                {...controlProps}
                className={hostStyles.textarea}
                rows={8}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                maxLength={maxLength}
            />
        )}
    </Field>
);

type SelectFieldProps = FieldProps & {
    value: string;
    onChange: (value: string) => void;
    /** Shown while nothing is picked. */
    placeholder: string;
    /** Whether the host can go back to nothing picked. */
    isOptional?: boolean;
    options: { value: string; label: string }[];
    /** Names a value that isn't one of the options. Without it, the value is its own name. */
    labelOf?: (value: string) => string;
};

export const SelectField = ({
    value,
    onChange,
    placeholder,
    isOptional,
    options,
    labelOf = (unlisted) => unlisted,
    ...field
}: SelectFieldProps) => (
    <Field {...field}>
        {(controlProps) => (
            <select
                {...controlProps}
                className={hostStyles.select}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                <option value="" disabled={!isOptional}>
                    {placeholder}
                </option>
                {withPicked(options, value, labelOf).map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        )}
    </Field>
);

/**
 * A browser shows the first option for a value that isn't one. uSync staff can give an event what hosts can't pick,
 * and an older one can have what's no longer offered. None of the options are known until there are any.
 */
const withPicked = (options: SelectFieldProps['options'], value: string, labelOf: (value: string) => string) =>
    !value || options.length === 0 || options.some((option) => option.value === value)
        ? options
        : [{ value, label: labelOf(value) }, ...options];

export type Choice<Value extends string> = {
    value: Value;
    label: string;
    description?: string;
    disabled?: boolean;
};

type ChoiceFieldProps<Value extends string> = FieldProps & {
    value: Value | '';
    onChange: (value: Value) => void;
    choices: Choice<Value>[];
    /** What the picked choice asks for, when that's an input for the same field. It shows the problem then. */
    input?: ReactNode;
};

/** One of a few choices, all in view. None is picked until the host picks it. */
export const ChoiceField = <Value extends string>({
    field,
    label,
    hint,
    value,
    onChange,
    choices,
    input,
}: ChoiceFieldProps<Value>) => {
    const { controlProps, problem } = useFieldProblem(field);
    const { id, 'data-fields': dataFields, 'aria-describedby': describedBy } = controlProps;
    // A disabled one can't be focused, and a link to the field has to lead somewhere.
    const first = choices.find(({ disabled }) => !disabled);
    return (
        <fieldset className={styles.choices} aria-describedby={input ? undefined : describedBy}>
            <legend className={hostStyles.fieldLabel}>{label}</legend>
            <div className={styles.choiceGrid}>
                {choices.map((choice) => (
                    <label
                        key={choice.value}
                        className={`${styles.choice} ${choice.value === value ? styles.choicePicked : ''}`}
                    >
                        <input
                            {...(choice === first && !input ? { id, 'data-fields': dataFields } : {})}
                            type="radio"
                            name={`${id}-choice`}
                            checked={choice.value === value}
                            disabled={choice.disabled}
                            onChange={() => onChange(choice.value)}
                        />
                        <span>
                            <strong>{choice.label}</strong>
                            {choice.description && <span>{choice.description}</span>}
                        </span>
                    </label>
                ))}
            </div>
            {hint && <p className={hostStyles.fieldHint}>{hint}</p>}
            {input ? <div className={styles.choiceInput}>{input}</div> : problem}
        </fieldset>
    );
};

type CheckboxFieldProps<Value extends string> = FieldProps & {
    picked: Value[];
    onChange: (picked: Value[]) => void;
    options: { value: Value; label: string }[];
    /** One checkbox for everything, and what that's saved as. */
    everything: { label: string; picks: Value[] };
};

/** Any number of choices, all in view. */
export const CheckboxField = <Value extends string>({
    field,
    label,
    hint,
    picked,
    onChange,
    options,
    everything,
}: CheckboxFieldProps<Value>) => {
    const { controlProps, problem } = useFieldProblem(field);
    const { id, 'data-fields': dataFields, 'aria-describedby': describedBy } = controlProps;
    const hasEverything = everything.picks.every((value) => picked.includes(value));
    // Only the options can be picked together: what stands for everything might not be one of them.
    const toggle = (value: Value) =>
        onChange(options.map((option) => option.value).filter((other) => picked.includes(other) !== (other === value)));
    return (
        <fieldset className={styles.choices} aria-describedby={describedBy}>
            <legend className={hostStyles.fieldLabel}>{label}</legend>
            <div className={styles.checkGrid}>
                <label className={hostStyles.checkRow}>
                    <input
                        id={id}
                        data-fields={dataFields}
                        type="checkbox"
                        checked={hasEverything}
                        onChange={() => onChange(hasEverything ? [] : everything.picks)}
                    />
                    {everything.label}
                </label>
                {options.map((option) => (
                    <label key={option.value} className={hostStyles.checkRow}>
                        <input
                            type="checkbox"
                            checked={picked.includes(option.value)}
                            onChange={() => toggle(option.value)}
                        />
                        {option.label}
                    </label>
                ))}
            </div>
            {hint && <p className={hostStyles.fieldHint}>{hint}</p>}
            {problem}
        </fieldset>
    );
};
