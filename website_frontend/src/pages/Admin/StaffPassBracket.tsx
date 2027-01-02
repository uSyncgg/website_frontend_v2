import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { LanBracketForm } from 'pages/Host/LanBracketForm';
import { bracketUrl, eventSeedingUrl } from 'routes/routePaths';
import {
    createStaffPassBracket,
    getBracketFormats,
    staffPassBracketHasResults,
    unpublishStaffPassBracket,
    type StaffPassBracket,
} from 'services/staffPasses';
import { getApiErrorMessage } from 'utils/apiError';
import { browserTimezone, startAt } from 'utils/zonedTime';
import styles from './AdminAnalytics.module.css';

// The bracket of a listed LAN's main event, on its staff pass page: a form to create it, then a
// link to seed it or, once published, to its public page, with Unpublish until a match has a result.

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

const CREATE_FORM_CLASSES = {
    form: styles.filterRow,
    label: styles.filterLabel,
    checkbox: styles.filterLabel,
    control: styles.select,
    button: styles.ghostButton,
    error: styles.error,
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
            {!bracket && creating && (
                <LanBracketForm
                    loadFormats={getBracketFormats}
                    create={(settings) => createStaffPassBracket(eventId, settings).then(onChanged)}
                    initialStart={{ date: listedLanStartDate(lanDate) ?? '', time: '' }}
                    startsAt={(start) => startAt(start, browserTimezone())}
                    classes={CREATE_FORM_CLASSES}
                />
            )}
        </section>
    );
};
