import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { BracketFormatOption, LanBracketSettings } from 'services/lanBrackets';
import { getApiErrorMessage, getLoadErrorMessage } from 'utils/apiError';
import { GROUPS_DOUBLE_ELIM } from 'utils/bracketFormats';
import type { LocalStart } from 'utils/zonedTime';
import { BEST_OF } from './hostShared';

const MIN_GROUPS = 2;
const MAX_GROUPS = 26;

/** The owner's dashboard and the staff pass page each have their own look. */
type FormClasses = Record<'form' | 'label' | 'checkbox' | 'control' | 'button' | 'error', string>;

type LanBracketFormProps = {
    /** Has to stay the same function between renders. */
    loadFormats: () => Promise<BracketFormatOption[]>;
    /** Resolves once the bracket is there. What it throws is shown, and the form stays. */
    create: (settings: LanBracketSettings) => Promise<unknown>;
    /** What the start is filled in with. Either can be blank. */
    initialStart: LocalStart;
    /** The moment of a start picked here. */
    startsAt: (start: LocalStart) => string;
    startHint?: ReactNode;
    /** Shown instead of the start's fields when it can't change. The initial one is sent. */
    fixedStart?: ReactNode;
    classes: FormClasses;
};

/** The settings a listed LAN's bracket is created with, for its owner and uSync staff alike. */
export const LanBracketForm = ({
    loadFormats,
    create,
    initialStart,
    startsAt,
    startHint,
    fixedStart,
    classes,
}: LanBracketFormProps) => {
    const [formats, setFormats] = useState<BracketFormatOption[] | null>(null);
    const [formatsError, setFormatsError] = useState<unknown>(null);
    const [format, setFormat] = useState('');
    const [bestOf, setBestOf] = useState(3);
    const [differentFinals, setDifferentFinals] = useState(false);
    const [finalBestOf, setFinalBestOf] = useState(5);
    const [groupCount, setGroupCount] = useState(MIN_GROUPS);
    const [groupBestOf, setGroupBestOf] = useState(3);
    const [start, setStart] = useState(initialStart);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        loadFormats()
            .then((options) => {
                if (cancelled) return;
                setFormats(options);
                setFormat((current) => current || (options[0]?.key ?? ''));
            })
            .catch((loadError: unknown) => {
                if (!cancelled) setFormatsError(loadError);
            });
        return () => {
            cancelled = true;
        };
    }, [loadFormats]);

    if (!formats) {
        return formatsError ? (
            <p className={classes.error}>
                {getLoadErrorMessage(formatsError, 'Unable to load the bracket formats right now.')}
            </p>
        ) : (
            <p>Loading bracket formats...</p>
        );
    }

    const hasFinal = formats.find((option) => option.key === format)?.hasFinal ?? false;
    const hasGroups = format === GROUPS_DOUBLE_ELIM;

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!start.date || !start.time) {
            setError('Pick a start date and time.');
            return;
        }
        if (hasFinal && differentFinals && finalBestOf === bestOf) {
            setError('Pick a different best of for the finals, or untick the box');
            return;
        }
        if (hasGroups && !(Number.isInteger(groupCount) && groupCount >= MIN_GROUPS && groupCount <= MAX_GROUPS)) {
            setError(`Pick between ${MIN_GROUPS} and ${MAX_GROUPS} groups.`);
            return;
        }
        setError('');
        setSubmitting(true);
        create({
            format,
            best_of: bestOf,
            final_best_of: hasFinal && differentFinals ? finalBestOf : null,
            ...(hasGroups && { group_count: groupCount, group_best_of: groupBestOf }),
            starts_at: startsAt(start),
        }).catch((requestError: unknown) => {
            setError(getApiErrorMessage(requestError));
            setSubmitting(false);
        });
    };

    return (
        <form aria-label="Create bracket" onSubmit={submit} className={classes.form}>
            <label className={classes.label}>
                Format{' '}
                <select className={classes.control} value={format} onChange={(e) => setFormat(e.target.value)}>
                    {formats.map((option) => (
                        <option key={option.key} value={option.key}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            {hasGroups && (
                <label className={classes.label}>
                    Groups{' '}
                    <input
                        className={classes.control}
                        type="number"
                        min={MIN_GROUPS}
                        max={MAX_GROUPS}
                        value={groupCount}
                        onChange={(changeEvent) => setGroupCount(Number(changeEvent.target.value))}
                    />
                </label>
            )}
            {hasGroups && (
                <select
                    className={classes.control}
                    aria-label="Group best of"
                    value={groupBestOf}
                    onChange={(changeEvent) => setGroupBestOf(Number(changeEvent.target.value))}
                >
                    {BEST_OF.map((count) => (
                        <option key={count} value={count}>
                            Groups: best of {count}
                        </option>
                    ))}
                </select>
            )}
            <label className={classes.label}>
                Best of{' '}
                <select className={classes.control} value={bestOf} onChange={(e) => setBestOf(Number(e.target.value))}>
                    {BEST_OF.map((count) => (
                        <option key={count} value={count}>
                            Best of {count}
                        </option>
                    ))}
                </select>
            </label>
            {hasFinal && (
                <label className={classes.checkbox}>
                    <input
                        type="checkbox"
                        checked={differentFinals}
                        onChange={(e) => setDifferentFinals(e.target.checked)}
                    />{' '}
                    Finals are a different best of
                </label>
            )}
            {hasFinal && differentFinals && (
                <select
                    className={classes.control}
                    aria-label="Finals best of"
                    value={finalBestOf}
                    onChange={(e) => setFinalBestOf(Number(e.target.value))}
                >
                    {BEST_OF.map((count) => (
                        <option key={count} value={count}>
                            Finals: best of {count}
                        </option>
                    ))}
                </select>
            )}
            {fixedStart ?? (
                <>
                    <label className={classes.label}>
                        Start date{' '}
                        <input
                            className={classes.control}
                            type="date"
                            value={start.date}
                            onChange={(e) => setStart({ ...start, date: e.target.value })}
                        />
                    </label>
                    <label className={classes.label}>
                        Start time{' '}
                        <input
                            className={classes.control}
                            type="time"
                            value={start.time}
                            onChange={(e) => setStart({ ...start, time: e.target.value })}
                        />
                    </label>
                    {startHint}
                </>
            )}
            <button type="submit" className={classes.button} disabled={submitting}>
                Create bracket
            </button>
            {error && (
                <p role="alert" className={classes.error}>
                    {error}
                </p>
            )}
        </form>
    );
};
