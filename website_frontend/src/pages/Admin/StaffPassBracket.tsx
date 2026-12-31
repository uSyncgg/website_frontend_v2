import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { BEST_OF } from 'pages/Host/hostShared';
import { bracketUrl, eventSeedingUrl } from 'routes/routePaths';
import {
    createStaffPassBracket,
    getBracketFormats,
    staffPassBracketHasResults,
    unpublishStaffPassBracket,
    type BracketFormatOption,
    type StaffPassBracket,
} from 'services/staffPasses';
import { GROUPS_DOUBLE_ELIM } from 'utils/bracketFormats';
import { getApiErrorMessage, getLoadErrorMessage } from 'utils/apiError';
import styles from './AdminAnalytics.module.css';

// The bracket of a listed LAN's main event, on its staff pass page: a form to create it, then a
// link to seed it or, once published, to its public page, with Unpublish until a match has a result.

const MIN_GROUPS = 2;
const MAX_GROUPS = 26;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const isoDate = (year: number, month: number, day: number): string | null => {
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

// Listed LANs store their date as free text ("Dec 12-14, 2026", "01/01/2030"). Its first day as
// yyyy-mm-dd, or null when it can't be read.
export const listedLanStartDate = (text: string): string | null => {
    const isoFormat = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
    if (isoFormat) return isoDate(Number(isoFormat[1]), Number(isoFormat[2]), Number(isoFormat[3]));
    const numeric = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(text);
    if (numeric) return isoDate(Number(numeric[3]), Number(numeric[1]), Number(numeric[2]));
    const named = /^\s*([a-z]{3,})\.?\s+(\d{1,2})\b.*?\b(\d{4})\b/i.exec(text);
    if (!named) return null;
    const month = MONTHS.findIndex((name) => named[1].toLowerCase().startsWith(name)) + 1;
    return month ? isoDate(Number(named[3]), month, Number(named[2])) : null;
};

const CreateBracketForm = ({
    eventId,
    lanDate,
    onCreated,
}: {
    eventId: string;
    lanDate: string;
    onCreated: () => void;
}) => {
    const [formats, setFormats] = useState<BracketFormatOption[] | null>(null);
    const [formatsError, setFormatsError] = useState<unknown>(null);
    const [format, setFormat] = useState('');
    const [bestOf, setBestOf] = useState(3);
    const [differentFinals, setDifferentFinals] = useState(false);
    const [finalBestOf, setFinalBestOf] = useState(5);
    const [groupCount, setGroupCount] = useState(MIN_GROUPS);
    const [groupBestOf, setGroupBestOf] = useState(3);
    const [startDate, setStartDate] = useState(() => listedLanStartDate(lanDate) ?? '');
    const [startTime, setStartTime] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        getBracketFormats()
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
    }, []);

    if (!formats) {
        return formatsError ? (
            <p className={styles.error}>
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
        if (!startDate || !startTime) {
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
        createStaffPassBracket(eventId, {
            format,
            best_of: bestOf,
            final_best_of: hasFinal && differentFinals ? finalBestOf : null,
            ...(hasGroups && { group_count: groupCount, group_best_of: groupBestOf }),
            starts_at: new Date(`${startDate}T${startTime}`).toISOString(),
        })
            .then(onCreated)
            .catch((requestError: unknown) => {
                setError(getApiErrorMessage(requestError));
                setSubmitting(false);
            });
    };

    return (
        <form aria-label="Create bracket" onSubmit={submit} className={styles.filterRow}>
            <label className={styles.filterLabel}>
                Format{' '}
                <select className={styles.select} value={format} onChange={(e) => setFormat(e.target.value)}>
                    {formats.map((option) => (
                        <option key={option.key} value={option.key}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            {hasGroups && (
                <label className={styles.filterLabel}>
                    Groups{' '}
                    <input
                        className={styles.select}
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
                    className={styles.select}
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
            <label className={styles.filterLabel}>
                Best of{' '}
                <select className={styles.select} value={bestOf} onChange={(e) => setBestOf(Number(e.target.value))}>
                    {BEST_OF.map((count) => (
                        <option key={count} value={count}>
                            Best of {count}
                        </option>
                    ))}
                </select>
            </label>
            {hasFinal && (
                <label className={styles.filterLabel}>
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
                    className={styles.select}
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
            <label className={styles.filterLabel}>
                Start date{' '}
                <input
                    className={styles.select}
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                />
            </label>
            <label className={styles.filterLabel}>
                Start time{' '}
                <input
                    className={styles.select}
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                />
            </label>
            <button type="submit" className={styles.ghostButton} disabled={submitting}>
                Create bracket
            </button>
            {error && (
                <p role="alert" className={styles.error}>
                    {error}
                </p>
            )}
        </form>
    );
};

type ResultCheck = 'checking' | 'none' | 'some' | 'unknown';

const UnpublishButton = ({ bracket, onUnpublished }: { bracket: StaffPassBracket; onUnpublished: () => void }) => {
    const complete = bracket.status === 'complete';
    const [results, setResults] = useState<ResultCheck>(complete ? 'some' : 'checking');
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (complete) return undefined;
        let cancelled = false;
        staffPassBracketHasResults(bracket.public_id)
            .then((hasResults) => {
                if (!cancelled) setResults(hasResults ? 'some' : 'none');
            })
            // The backend refuses an unpublish after a result anyway, so a failed check leaves the button on.
            .catch(() => {
                if (!cancelled) setResults('unknown');
            });
        return () => {
            cancelled = true;
        };
    }, [bracket.public_id, complete]);

    const unpublish = () => {
        if (!window.confirm('Unpublish this bracket and go back to seeding? Its matches are thrown away.')) return;
        setError('');
        setWorking(true);
        unpublishStaffPassBracket(bracket.public_id)
            .then(onUnpublished)
            .catch((requestError: unknown) => {
                setError(getApiErrorMessage(requestError));
                setWorking(false);
            });
    };

    return (
        <div>
            <button
                type="button"
                className={styles.ghostButton}
                disabled={working || results === 'checking' || results === 'some'}
                onClick={unpublish}
            >
                Unpublish
            </button>
            {results === 'some' && (
                <p className={styles.cardSubtitle}>A match already has a result, so it can't be unpublished.</p>
            )}
            {results === 'none' && (
                <p className={styles.cardSubtitle}>
                    Unpublish puts the bracket back to seeding until the first result.
                </p>
            )}
            {results === 'unknown' && <p className={styles.error}>Couldn't check for results</p>}
            {error && (
                <p role="alert" className={styles.error}>
                    {error}
                </p>
            )}
        </div>
    );
};

export const StaffPassBracketSection = ({
    eventId,
    lanDate,
    bracket,
    onChanged,
}: {
    eventId: string;
    lanDate: string;
    bracket: StaffPassBracket | null;
    // After staff create or unpublish the bracket: the pass page reloads.
    onChanged: () => void;
}) => {
    const [creating, setCreating] = useState(false);

    return (
        <section className={styles.card} aria-label="Bracket">
            <div className={styles.cardHeader}>
                <div>
                    <h2 className={styles.cardTitle}>Bracket</h2>
                    <p className={styles.cardSubtitle}>
                        {bracket
                            ? `The main event's bracket is ${bracket.status === 'draft' ? 'not published yet' : bracket.status}.`
                            : 'The main event has no bracket yet.'}
                    </p>
                </div>
                {bracket &&
                    (bracket.status === 'draft' ? (
                        <Link to={eventSeedingUrl(bracket.public_id)}>Seed bracket</Link>
                    ) : (
                        <Link to={bracketUrl(bracket.public_id)}>View bracket</Link>
                    ))}
                {bracket && bracket.status !== 'draft' && (
                    <UnpublishButton bracket={bracket} onUnpublished={onChanged} />
                )}
                {!bracket && !creating && (
                    <button type="button" className={styles.ghostButton} onClick={() => setCreating(true)}>
                        Create bracket
                    </button>
                )}
            </div>
            {!bracket && creating && <CreateBracketForm eventId={eventId} lanDate={lanDate} onCreated={onChanged} />}
        </section>
    );
};
