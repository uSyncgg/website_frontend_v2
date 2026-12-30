import { useEffect, useId } from 'react';
import { FaTimes } from 'react-icons/fa';
import { ShareButton as SiteShareButton } from 'components/ShareButton/ShareButton';
import { EVENT_TYPES, PLATFORMS, gameDisplayName, isListedLan, statedPrize } from 'utils/hostEvents';
import { DismissibleError } from 'components/DismissibleError/DismissibleError';
import { bracketUrl } from 'routes/routePaths';
import { useBracketError, clearBracketError, STAGE_LABELS } from 'services/brackets';
import styles from './Host.module.css';

export const TEAM_SIZES = ['1v1', '2v2', '3v3', '4v4', '5v5'];
export const BEST_OF = [1, 3, 5, 7];

// An event's (or summary's) format name, as the server sends it.
export const formatLabel = (event) => event.formatLabel ?? event.format;

// "Single Elimination, best of 3 (finals best of 7)".
export const formatSummary = (event) =>
    `${formatLabel(event)}, best of ${event.bestOf}${event.finalBestOf ? ` (finals best of ${event.finalBestOf})` : ''}`;

// "Online · PC allowed" or the LAN's venue.
export const locationLabel = (event) =>
    event.locationType === 'online' ? `Online${event.platform ? ` · ${PLATFORMS[event.platform]}` : ''}` : event.venue;

export { gameDisplayName };

// The host's custom restrictions, as a list (nothing when there are none).
export const RestrictionList = ({ event }) =>
    event.restrictions?.length ? (
        <ul className={styles.restrictionList}>
            {event.restrictions.map((r, i) => (
                <li key={i}>{r}</li>
            ))}
        </ul>
    ) : null;

// The event's ruleset (GLOSSARY: Ruleset): its name and a link out to the official rules.
// Events for games without rulesets, and older events, have none.
export const RulesetInfo = ({ event }) =>
    event.ruleset ? (
        <p className={styles.preWrap}>
            Played under <strong>{event.ruleset.name}</strong>.{' '}
            <a href={event.ruleset.url} target="_blank" rel="noopener noreferrer" className={styles.externalLink}>
                View official rules ↗
            </a>
        </p>
    ) : (
        <p className={styles.muted}>No ruleset picked for this event.</p>
    );

export const formatDate = (iso) =>
    new Date(iso).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });

export const entrantsById = (event) => Object.fromEntries(event.entrants.map((e) => [e.id, e]));

export const isTeamEvent = (event) => event.teamSize !== '1v1';
export const unitLabel = (event, plural = true) =>
    isTeamEvent(event) ? (plural ? 'teams' : 'team') : plural ? 'players' : 'player';

// "13 / 16" or "13 (no cap)" for uncapped events.
// Every entrant takes a spot, including ones that still need players.
export const capacityLabel = (event) => {
    const count = event.entrants.length;
    return event.maxEntrants == null ? `${count} (no cap)` : `${count} / ${event.maxEntrants}`;
};

export const publicEventUrl = (event) => `${window.location.origin}${bracketUrl(event.id)}`;

export const StageChip = ({ stage }) => (
    <span className={`${styles.chip} ${styles[`stage_${stage}`]}`}>{STAGE_LABELS[stage]}</span>
);

// The last thing that went wrong saving to the server (a sign-up, a score, a seeding...).
export const BracketError = () => {
    const error = useBracketError();
    if (!error) return null;
    return <DismissibleError message={error} onDismiss={clearBracketError} className={styles.mockBanner} />;
};

// While an event loads (undefined) or when it doesn't exist (null).
export const EventLoading = ({ event, backTo, backLabel }) => (
    <div className={`standardContainer ${styles.page}`}>
        <div className={`${styles.inner} ${styles.emptyState}`}>
            {event === undefined ? (
                <p className={styles.muted}>Loading event…</p>
            ) : (
                <>
                    <h1 className={styles.sectionTitle}>Event not found</h1>
                    <a href={backTo} className={styles.secondaryBtn}>
                        {backLabel}
                    </a>
                </>
            )}
        </div>
    </div>
);

export const Modal = ({ title, onClose, children }) => {
    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div
            className={styles.overlay}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className={styles.modal}>
                <div className={styles.modalHeader}>
                    <h3 className={styles.modalTitle}>{title}</h3>
                    <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Close">
                        <FaTimes />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
};

// Share the public event page (where people can see the details and sign up), with the site's
// one ShareButton (copy link, share sheet, X, email).
export const ShareButton = ({ event, className }) => (
    <SiteShareButton
        title={event.name}
        text={`Sign up for ${event.name} on uSync`}
        url={publicEventUrl(event)}
        className={className}
    />
);

// The Details card on the staff overview and the public page. Each page passes its own hosted-only
// rows (staff and players see them worded differently); a listed LAN shows only its stated prize instead.
export const EventDetailsCard = ({ event, hostedRows }) => {
    const titleId = useId();
    const prize = statedPrize(event);
    return (
        <section className={styles.card} aria-labelledby={titleId}>
            <h2 id={titleId} className={styles.sectionTitle}>
                Details
            </h2>
            <dl className={styles.detailList}>
                <dt>Type</dt>
                <dd>{EVENT_TYPES[event.eventType] ?? '-'}</dd>
                <dt>Game</dt>
                <dd>{gameDisplayName(event)}</dd>
                <dt>Format</dt>
                <dd>{formatSummary(event)}</dd>
                <dt>Team size</dt>
                <dd>{event.teamSize}</dd>
                <dt>Starts</dt>
                <dd>{formatDate(event.startsAt)}</dd>
                <dt>Location</dt>
                <dd>{locationLabel(event)}</dd>
                {!isListedLan(event)
                    ? hostedRows
                    : prize && (
                          <>
                              <dt>Prize</dt>
                              <dd>{prize}</dd>
                          </>
                      )}
            </dl>
        </section>
    );
};
