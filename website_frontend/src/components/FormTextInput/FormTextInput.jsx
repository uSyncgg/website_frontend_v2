import { get, useFormContext } from 'react-hook-form';
import styles from './FormTextInput.module.css';

export const FormTextInput = ({
    id,
    required,
    name,
    placeholder,
    label,
    type = '',
    min,
    max,
    disabled,
    taken = '',
    image = '',
    initials = '',
    inputClassName,
    errorClassName,
    labelClassName,
    imageClassName = '',
    onFieldBlur,
    rules, // extra react-hook-form rules (minLength, validate, ...)
}) => {
    const {
        register,
        formState: { errors },
    } = useFormContext();
    const { onBlur: rhfOnBlur, ...fieldProps } = register(name, {
        required: required ? 'This field is required' : false,
        ...rules,
    });
    const isRow = !!(image || initials);
    // get() walks dotted names like "venues.0.name", which errors[name] can't.
    const error = get(errors, name);

    return (
        <div className={`${styles.field} ${isRow ? styles.linkRow : ''}`}>
            {image && <img src={image} title={name} alt="" className={`${styles.linkGlyph} ${imageClassName}`} />}
            {!image && initials && (
                <span title={name} className={`${styles.linkGlyph} ${styles.linkGlyphText} ${imageClassName}`}>
                    {initials}
                </span>
            )}
            {label && (
                <label htmlFor={id} className={`${isRow ? styles.linkLabel : styles.label} ${labelClassName}`}>
                    {label}
                </label>
            )}
            <input
                id={id}
                {...fieldProps}
                onBlur={(e) => {
                    rhfOnBlur(e);
                    onFieldBlur?.(e.target.value);
                }}
                placeholder={placeholder}
                type={type}
                min={min}
                max={max}
                className={`${isRow ? styles.linkInput : styles.input} ${inputClassName}`}
                disabled={disabled}
                readOnly={disabled}
            />

            {error && <span className={`${styles.error} ${errorClassName}`}>{error.message}</span>}

            {taken !== '' && <span className={`${styles.error} ${errorClassName}`}>{taken} is already taken.</span>}
        </div>
    );
};
