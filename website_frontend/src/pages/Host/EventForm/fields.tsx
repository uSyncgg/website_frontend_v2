import type { ReactNode } from 'react';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventForm } from './EventFormContext';
import type { SavedField } from './eventForm';

/** The id of a field's first input, for linking to it and focusing it. */
export const fieldId = (field: SavedField): string => `event-${field}`;

const problemId = (field: SavedField) => `${fieldId(field)}-problem`;

type ControlProps = { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined };

/**
 * Why each of the fields couldn't be saved, and what their inputs need to point to it. Pass every
 * field the API may refuse for what the host typed there.
 */
export const useFieldProblem = (...fields: [SavedField, ...SavedField[]]) => {
    const { problems } = useEventForm();
    const reason = fields.map((field) => problems[field]?.reason).find(Boolean);
    const [first] = fields;
    const controlProps: ControlProps = {
        id: fieldId(first),
        'aria-invalid': !!reason,
        'aria-describedby': reason ? problemId(first) : undefined,
    };
    return {
        controlProps,
        problem: reason ? (
            <p id={problemId(first)} className={hostStyles.fieldError}>
                {reason}
            </p>
        ) : null,
    };
};

type FieldProps = { field: SavedField; label: string; hint?: ReactNode };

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

type TextFieldProps = FieldProps & {
    value: string;
    onChange: (value: string) => void;
    type?: 'text' | 'url' | 'date';
    placeholder?: string;
    maxLength?: number;
};

export const TextField = ({ value, onChange, type = 'text', placeholder, maxLength, ...field }: TextFieldProps) => (
    <Field {...field}>
        {(controlProps) => (
            <input
                {...controlProps}
                type={type}
                className={hostStyles.input}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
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
    options: { value: string; label: string }[];
};

export const SelectField = ({ value, onChange, placeholder, options, ...field }: SelectFieldProps) => (
    <Field {...field}>
        {(controlProps) => (
            <select
                {...controlProps}
                className={hostStyles.select}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                <option value="" disabled>
                    {placeholder}
                </option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        )}
    </Field>
);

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
};

/** One of a few choices, all in view. None is picked until the host picks it. */
export const ChoiceField = <Value extends string>({
    field,
    label,
    hint,
    value,
    onChange,
    choices,
}: ChoiceFieldProps<Value>) => {
    const { controlProps, problem } = useFieldProblem(field);
    const { id, 'aria-describedby': describedBy } = controlProps;
    return (
        <fieldset className={styles.choices} aria-describedby={describedBy}>
            <legend className={hostStyles.fieldLabel}>{label}</legend>
            <div className={styles.choiceGrid}>
                {choices.map((choice, index) => (
                    <label
                        key={choice.value}
                        className={`${styles.choice} ${choice.value === value ? styles.choicePicked : ''}`}
                    >
                        <input
                            id={index === 0 ? id : undefined}
                            type="radio"
                            name={id}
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
            {problem}
        </fieldset>
    );
};
