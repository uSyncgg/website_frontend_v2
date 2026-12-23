import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { FaPlus, FaTrash } from 'react-icons/fa';
import { useCurrentUser } from 'hooks';
import { createEvent, useHostEvent, useBracketMeta, rulesetsFor, teamSizeOf } from 'services/brackets';
import { useWallet } from 'services/wallet';
import { formatMoney, parseMoneyInput, toMoneyInput } from 'utils/moneyFormat';
import { PROFILE_LABELS, canHostBrackets, profileUrl } from 'utils/profiles';
import {
    EVENT_TYPES,
    HOSTING_DASHBOARD_PATH,
    PLATFORMS,
    POSTABLE_EVENT_TYPES,
    TOURNAMENT_GAME,
} from 'utils/hostEvents';
import { ordinal } from 'utils/placement';
import { PlayerPicker } from 'components/Teams/TeamParts';
import { BEST_OF, BracketError, TEAM_SIZES } from './hostShared';
import { SearchSelect } from './SearchSelect';
import { DEFAULT_PLATFORM_FEE_BPS, lowestPassPriceCents, passPricing } from 'utils/platformFee';
import { MAX_PLACEMENTS, eventMoneyProblems, eventPoolBreakdown } from 'utils/eventPool';
import styles from './Host.module.css';

// Same shape as the existing pass portal (/passes/:slug): pass tiers, per-player
// fields, extra questions, and the Platform Fee on top of the Pass price.
// Gamertag is always asked for; Discord and Twitter / X are the only other IDs.
const PLAYER_FIELD_OPTIONS = ['Discord', 'Twitter / X'];
const MAX_RESTRICTIONS = 10;

const defaultStart = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return { date: d.toISOString().slice(0, 10), time: '19:00' };
};

const blankTier = () => ({ name: '', price: '', capacity: '' });
const blankQuestion = () => ({ label: '', type: 'text', options: '', required: false });

const pad = (n) => String(n).padStart(2, '0');

// ---- entry fee and prize money (see GLOSSARY.md on the backend) -------------------------
// Payments: 'free', 'wallet' (an entry fee per player, paid from uSync wallets) or 'passes'
// (the Stripe pass portal). Prize money: 'none', 'guaranteed' (the host pays it up front, when
// sign-ups open) or 'entry_funded' (what's left of the entry fees after uSync's 5% and the
// host's cut). The payout structure is whole percents per placement, 1 to MAX_PLACEMENTS placements.
const SPLIT_PRESETS = { 1: [100], 2: [70, 30], 3: [50, 30, 20], 4: [40, 30, 20, 10] };

const defaultSplit = (placements) => {
    if (SPLIT_PRESETS[placements]) return SPLIT_PRESETS[placements].map(String);
    const each = Math.floor(100 / placements);
    return Array.from({ length: placements }, (_, i) => String(i === 0 ? each + (100 - each * placements) : each));
};

const blankMoney = () => ({
    fee: '',
    prize: 'none',
    guarantee: '',
    hostCut: '10',
    placements: 3,
    split: defaultSplit(3),
});

// An uncapped event has no max to preview, so the money preview assumes this many entrants.
const DEFAULT_PREVIEW_ENTRANTS = 8;

const moneyFromTemplate = (money) => {
    if (!money?.prizeFunding && !money?.entryFeeCents) return blankMoney();
    const split = (money.payoutStructure ?? [10000]).map((bps) => String(bps / 100));
    return {
        fee: money.entryFeeCents ? toMoneyInput(money.entryFeeCents) : '',
        prize: money.prizeFunding ?? 'none',
        // Whole dollars ("100", not "100.00"): the guarantee field only takes whole dollars.
        guarantee: money.guaranteeCents ? toMoneyInput(money.guaranteeCents, { wholeDollars: true }) : '',
        hostCut: money.hostCutBps != null ? String(money.hostCutBps / 100) : '10',
        placements: split.length,
        split,
    };
};

// The one non-money rule: a wallet Entry Fee needs a prize. The money checks live in eventPool
// (the server checks all of this again).
const prizeChoiceProblems = (mode, money) =>
    mode === 'wallet' && money.prize === 'none'
        ? { prize: 'Choose how the prize is paid: guaranteed by you, or from the entry fees' }
        : {};

// '' leaves the host to choose, as when duplicating a league from when they could be posted.
const postableType = (type) => (POSTABLE_EVENT_TYPES.includes(type) ? type : '');

// The form's fields filled from an earlier event (Duplicate on the Archived tab). The date moves
// to next week; the time of day, settings, sign-up form, payments and admins carry over.
const fromTemplate = (event, base) => {
    const at = new Date(event.startsAt);
    return {
        ...base,
        name: event.name,
        eventType: postableType(event.eventType),
        game: event.gameKey ?? base.game,
        gameTitle: event.gameTitleKey ?? '',
        gameMode: event.gameModeKey ?? '',
        ruleset: event.ruleset?.key ?? '',
        format: event.format,
        teamSize: event.teamSize,
        bestOf: event.bestOf,
        differentFinals: !!event.finalBestOf,
        finalBestOf: event.finalBestOf ?? base.finalBestOf,
        maxEntrants: event.maxEntrants == null ? base.maxEntrants : String(event.maxEntrants),
        uncapped: event.maxEntrants == null,
        useMin: event.minEntrants != null,
        minEntrants: event.minEntrants == null ? base.minEntrants : String(event.minEntrants),
        platform: event.platform ?? base.platform,
        time: `${pad(at.getHours())}:${pad(at.getMinutes())}`,
        venue: event.venue ?? '',
        prize: event.prize ?? '',
        description: event.description ?? '',
        noShowMinutes: event.noShowMinutes == null ? base.noShowMinutes : String(event.noShowMinutes),
        noShowOff: event.noShowMinutes == null,
        payMode: event.money?.entryFeeCents ? 'wallet' : event.payments?.enabled ? 'passes' : 'free',
    };
};

// Games, titles, modes, rulesets and formats come from the lookup tables (GET /brackets/meta).
const sameName = (a, b) => (a ?? '').replace(/\s/g, '').toLowerCase() === (b ?? '').replace(/\s/g, '').toLowerCase();

// Shows the buyer's total so the host sees the Platform Fee is added on top, not taken out of their price.
const PassPricePreview = ({ priceCents }) => {
    const { price, fee, total } = passPricing(priceCents);
    return (
        <span className={styles.tierTotal}>
            Player pays {formatMoney(total)} ({formatMoney(price)} + {formatMoney(fee)} Platform Fee)
        </span>
    );
};

// /host/events/new, or /host/events/new?profile=<public_id> from a host or venue profile's
// "Add event" button: the event is posted as that profile (or the one you're viewing as) and
// listed on it. ?type= and ?game= pre-fill the form from the page the host came from (the
// "Add your event" button on a game's LANs page opens it as a LAN for that game).
export const CreateEvent = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { profiles, defaultProfile } = useCurrentUser();
    // Posted as the profile the button was on, otherwise the one you're viewing as.
    const requested = profiles.find((p) => p.public_id === searchParams.get('profile') && canHostBrackets(p));
    const hostProfile = requested ?? (canHostBrackets(defaultProfile) ? defaultProfile : undefined);
    const backTo = hostProfile ? profileUrl(hostProfile) : HOSTING_DASHBOARD_PATH;
    const start = defaultStart();
    const typeParam = searchParams.get('type');
    const gameParam = searchParams.get('game');
    const [form, setForm] = useState({
        name: '',
        eventType: postableType(typeParam),
        game: '',
        gameTitle: '',
        gameMode: '',
        ruleset: '',
        format: 'single_elim',
        teamSize: '1v1',
        bestOf: 3,
        differentFinals: false,
        finalBestOf: 5,
        maxEntrants: '16',
        uncapped: false,
        useMin: false,
        minEntrants: '4',
        platform: 'pc_allowed',
        date: start.date,
        time: start.time,
        venue: '',
        prize: '',
        description: '',
        noShowMinutes: '10',
        noShowOff: false,
        payMode: 'free',
    });
    const [money, setMoney] = useState(blankMoney());
    const setMoneyField = (field, value) => setMoney((m) => ({ ...m, [field]: value }));
    const setPlacements = (placements) => setMoney((m) => ({ ...m, placements, split: defaultSplit(placements) }));
    const setShare = (i, value) => setMoney((m) => ({ ...m, split: m.split.map((x, j) => (j === i ? value : x)) }));
    const { wallet } = useWallet(true);
    // Custom restrictions the host types in (e.g. "No snipers", "Controller only").
    const [restrictions, setRestrictions] = useState([]);
    // Players invited to help run the event; each accepts from their notifications.
    const [admins, setAdmins] = useState([]);
    const [payments, setPayments] = useState({
        notifyEmail: '',
        tiers: [{ name: 'Player Pass', price: '', capacity: '' }],
    });
    // What every player fills in when they sign up (free or paid), so the host knows who joined.
    const [signupForm, setSignupForm] = useState({ playerFields: ['Discord'], questions: [] });
    const [submitted, setSubmitted] = useState(false);
    const meta = useBracketMeta();

    // ?game= is a game's name (from the page the host came from); match it to a lookup key.
    useEffect(() => {
        if (!meta || form.game) return;
        const fromParam = meta.games.find((g) => sameName(g.name, gameParam));
        setForm((f) => ({ ...f, game: (fromParam ?? meta.games[0])?.key ?? '' }));
    }, [meta, form.game, gameParam]);

    // ?from=<event id>: start from an earlier event's settings (filled once it loads).
    const fromId = searchParams.get('from');
    const template = useHostEvent(fromId);
    const applied = useRef(false);
    useEffect(() => {
        if (!template || applied.current) return;
        applied.current = true;
        setForm((f) => fromTemplate(template, f));
        setMoney(moneyFromTemplate(template.money));
        setRestrictions(template.restrictions ?? []);
        setAdmins((template.admins ?? []).filter((a) => a.status === 'accepted'));
        if (template.payments?.enabled) {
            setPayments({
                notifyEmail: template.payments.notifyEmail ?? '',
                tiers: template.payments.tiers?.length ? template.payments.tiers : [blankTier()],
            });
        }
        const form = template.signupForm ?? {};
        setSignupForm({
            playerFields: (form.playerFields ?? []).filter((f) => PLAYER_FIELD_OPTIONS.includes(f)),
            questions: form.questions ?? [],
        });
    }, [template]);

    const set = (field) => (e) =>
        setForm((f) => ({ ...f, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
    const setValue = (field, value) => setForm((f) => ({ ...f, [field]: value }));
    const setPay = (field, value) => setPayments((p) => ({ ...p, [field]: value }));
    const setTier = (i, field, value) =>
        setPay(
            'tiers',
            payments.tiers.map((t, j) => (j === i ? { ...t, [field]: value } : t)),
        );
    const setSignup = (field, value) => setSignupForm((f) => ({ ...f, [field]: value }));
    const setQuestion = (i, field, value) =>
        setSignup(
            'questions',
            signupForm.questions.map((q, j) => (j === i ? { ...q, [field]: value } : q)),
        );
    const togglePlayerField = (f) =>
        setSignup(
            'playerFields',
            signupForm.playerFields.includes(f)
                ? signupForm.playerFields.filter((x) => x !== f)
                : [...signupForm.playerFields, f],
        );

    // LANs are in person (they need a venue); everything else is online.
    const isLan = form.eventType === 'lan';
    // Only Call of Duty tournaments can be posted for now.
    const isTournament = form.eventType === 'tournament';
    const games = meta?.games ?? [];
    const gameEntry = isTournament
        ? games.find((g) => sameName(g.name, TOURNAMENT_GAME))
        : games.find((g) => g.key === form.game);
    const game = gameEntry?.key ?? '';
    const gameName = gameEntry?.name ?? 'game';
    const gameOptions = games.map((g) => ({ value: g.key, label: g.name }));
    const titles = (gameEntry?.titles ?? []).map((t) => ({
        value: t.key,
        label: t.name,
        hint: t.year ? String(t.year) : undefined,
    }));
    // A title or mode only counts if it belongs to the game in play: switching game (or to a
    // Tournament, which is always Call of Duty) drops one from the old game rather than saving a
    // mismatch. Games without titles never show the title picker.
    const gameTitle = titles.some((t) => t.value === form.gameTitle) ? form.gameTitle : '';
    const titleEntry = gameEntry?.titles.find((t) => t.key === gameTitle);
    const modes = (gameEntry?.modes ?? [])
        .filter((m) => !titleEntry || titleEntry.modes.includes(m.key))
        .map((m) => ({ value: m.key, label: m.name }));
    const gameMode = modes.some((m) => m.value === form.gameMode) ? form.gameMode : '';
    // Rulesets work the same way: a general one survives a title change, a title's own doesn't.
    const rulesetEntries = rulesetsFor(gameEntry, gameTitle);
    const rulesets = rulesetEntries.map((r) => ({ value: r.key, label: r.name }));
    const ruleset = rulesetEntries.find((r) => r.key === form.ruleset);
    const formats = meta?.formats ?? [];
    const hasFinal = !!formats.find((f) => f.key === form.format)?.hasFinal;

    const chooseGame = (g) =>
        setForm((f) => (g === f.game ? f : { ...f, game: g, gameTitle: '', gameMode: '', ruleset: '' }));

    const maxNum = Number(form.maxEntrants);
    const minNum = Number(form.minEntrants);
    const errors = {
        name: !form.name.trim() && 'Give your event a name',
        eventType: !form.eventType && 'Pick what kind of event this is',
        game: !game && 'Pick a game',
        gameTitle: titles.length > 0 && !gameTitle && `Pick which ${gameName} game`,
        gameMode: modes.length > 0 && !gameMode && 'Pick a game mode',
        ruleset: rulesets.length > 0 && !ruleset && 'Pick the ruleset your event is played under',
        venue: isLan && !form.venue.trim() && 'Add where the LAN is held',
        maxEntrants:
            !form.uncapped &&
            (!Number.isInteger(maxNum) || maxNum < 2) &&
            'Enter a whole number of 2 or more, or tick "No cap"',
        minEntrants:
            form.useMin &&
            (!Number.isInteger(minNum) || minNum < 2
                ? 'Enter a whole number of 2 or more'
                : !form.uncapped && minNum > maxNum
                  ? "The minimum can't be more than the maximum"
                  : false),
        finalBestOf:
            hasFinal &&
            form.differentFinals &&
            Number(form.finalBestOf) === Number(form.bestOf) &&
            'Pick a different best of for the finals, or untick the box',
        restrictions: restrictions.some((r) => !r.trim()) && 'Fill in or remove the empty restriction',
        noShowMinutes:
            !form.noShowOff &&
            !(Number(form.noShowMinutes) >= 0) &&
            'Enter how many minutes to wait, or turn the timer off',
        notifyEmail:
            form.payMode === 'passes' &&
            !/^\S+@\S+\.\S+$/.test(payments.notifyEmail) &&
            'Add the email we should notify about new sign-ups',
        tiers:
            form.payMode === 'passes' &&
            payments.tiers.some((t) => !t.name.trim() || !(parseMoneyInput(t.price) > 0)) &&
            'Every pass needs a name and a price above $0',
        ...(form.payMode === 'passes'
            ? {}
            : {
                  ...eventMoneyProblems(money, { chargesEntryFee: form.payMode === 'wallet' }),
                  ...prizeChoiceProblems(form.payMode, money),
              }),
    };
    const hasErrors = Object.values(errors).some(Boolean);
    const err = (key) => submitted && errors[key] && <p className={styles.fieldError}>{errors[key]}</p>;

    // The max prize pool preview: the event pool breakdown if the event fills to its max entrants.
    // Null while any money setting it depends on fails its checks, so no made-up amount shows.
    const previewEntrants = form.uncapped
        ? DEFAULT_PREVIEW_ENTRANTS
        : Math.max(2, Number(form.maxEntrants) || DEFAULT_PREVIEW_ENTRANTS);
    const previewFeeCents = form.payMode === 'wallet' ? parseMoneyInput(money.fee) : 0;
    const maxEventPool =
        errors.fee || errors.guarantee || errors.hostCut
            ? null
            : eventPoolBreakdown(
                  {
                      entryFeeCents: previewFeeCents,
                      teamSize: teamSizeOf(form),
                      prizeFunding: money.prize,
                      guaranteeCents: parseMoneyInput(money.guarantee),
                      hostCutBps: Number(money.hostCut) * 100,
                      platformFeeBps: DEFAULT_PLATFORM_FEE_BPS,
                      payoutStructure: errors.split ? [] : money.split.map((share) => Number(share) * 100),
                  },
                  previewEntrants,
              );

    const [saving, setSaving] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setSubmitted(true);
        if (hasErrors) return;
        if (!hostProfile) return;
        setSaving(true);
        const { date, time, uncapped, payMode, noShowOff, differentFinals, useMin, ...rest } = form;
        const usePayments = payMode === 'passes';
        const feeCents = payMode === 'wallet' ? parseMoneyInput(money.fee) : null;
        const prizeMoney = payMode !== 'passes' && money.prize !== 'none';
        const id = await createEvent({
            ...rest,
            name: form.name.trim(),
            game,
            gameTitle: gameTitle || null,
            gameMode: gameMode || null,
            ruleset: ruleset?.key ?? null,
            venue: isLan ? form.venue.trim() : '',
            bestOf: Number(form.bestOf),
            finalBestOf: hasFinal && differentFinals ? Number(form.finalBestOf) : null,
            maxEntrants: uncapped ? null : maxNum,
            minEntrants: useMin ? minNum : null,
            restrictions: restrictions.map((r) => r.trim()),
            admins: admins.map((a) => a.public_id),
            noShowMinutes: noShowOff ? null : Number(form.noShowMinutes),
            startsAt: new Date(`${date}T${time}`).toISOString(),
            entryFee: usePayments
                ? formatMoney(lowestPassPriceCents(payments.tiers))
                : feeCents
                  ? formatMoney(feeCents)
                  : 'Free',
            prize: prizeMoney ? '' : form.prize,
            payments: usePayments ? { enabled: true, ...payments } : { enabled: false },
            entryFeeCents: feeCents,
            prizeFunding: prizeMoney ? money.prize : null,
            guaranteeCents: prizeMoney && money.prize === 'guaranteed' ? parseMoneyInput(money.guarantee) : null,
            hostCutBps: prizeMoney && money.prize === 'entry_funded' ? Number(money.hostCut) * 100 : null,
            payoutStructure: prizeMoney ? money.split.map((share) => Number(share) * 100) : null,
            signupForm: {
                ...signupForm,
                questions: signupForm.questions.filter((q) => q.label.trim()),
            },
            registrationOpen: true,
            hostProfile: hostProfile.public_id,
        });
        setSaving(false);
        if (id) navigate(`/host/events/${id}`);
    };

    const unit = form.teamSize === '1v1' ? 'players' : 'teams';

    return (
        <div className={`standardContainer ${styles.page}`}>
            <title>uSync | Create Event</title>
            <meta name="robots" content="noindex, nofollow" />

            <div className={styles.narrow}>
                <BracketError />
                <div className={styles.pageHeader}>
                    <div>
                        <p className={styles.eyebrow}>
                            <Link to={backTo} className={styles.eyebrow}>
                                {hostProfile ? hostProfile.username : 'Event Dashboard'}
                            </Link>
                        </p>
                        <h1 className={styles.title}>{template ? 'Duplicate an event' : 'Create an event'}</h1>
                        {template && (
                            <p className={styles.subtitle}>
                                Starting from <strong>{template.name}</strong>. Check the date and change anything you
                                need.
                            </p>
                        )}
                        <p className={styles.subtitle}>
                            {hostProfile && (
                                <>
                                    Posting as <strong>{hostProfile.username}</strong> (
                                    {PROFILE_LABELS[hostProfile.type]}), so it shows on that profile.{' '}
                                </>
                            )}
                            Players can sign up as soon as you create it. You'll build the bracket once sign-ups close.
                        </p>
                    </div>
                </div>

                <form className={styles.form} onSubmit={submit} noValidate>
                    <section className={`${styles.card} ${styles.form}`}>
                        <h2 className={styles.sectionTitle}>The basics</h2>
                        <div className={styles.field}>
                            <label htmlFor="eventType">Event type</label>
                            <select
                                id="eventType"
                                className={styles.select}
                                value={form.eventType}
                                onChange={set('eventType')}
                            >
                                <option value="" disabled>
                                    Choose a type
                                </option>
                                {POSTABLE_EVENT_TYPES.map((key) => (
                                    <option key={key} value={key}>
                                        {EVENT_TYPES[key]}
                                    </option>
                                ))}
                            </select>
                            {form.eventType && (
                                <p className={styles.fieldHint}>
                                    {isLan ? 'LANs are held in person.' : 'Played online.'}
                                </p>
                            )}
                            {err('eventType')}
                        </div>

                        <div className={styles.field}>
                            <label htmlFor="name">Event name</label>
                            <input
                                id="name"
                                className={styles.input}
                                value={form.name}
                                onChange={set('name')}
                                placeholder="e.g. Friday Night 1v1s"
                                maxLength={80}
                            />
                            {err('name')}
                        </div>

                        <div className={styles.fieldRow}>
                            <div className={styles.field}>
                                <label htmlFor="game">Game</label>
                                <SearchSelect
                                    id="game"
                                    value={game}
                                    options={gameOptions}
                                    onChange={chooseGame}
                                    disabled={isTournament || !meta}
                                    placeholder={meta ? 'Choose a game' : 'Loading games…'}
                                    searchPlaceholder="Search games"
                                />
                                {err('game')}
                                {isTournament && (
                                    <p className={styles.fieldHint}>Only Call of Duty tournaments for now.</p>
                                )}
                            </div>
                            <div className={styles.field}>
                                <label htmlFor="teamSize">Team size</label>
                                <select
                                    id="teamSize"
                                    className={styles.select}
                                    value={form.teamSize}
                                    onChange={set('teamSize')}
                                >
                                    {TEAM_SIZES.map((t) => (
                                        <option key={t}>{t}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {titles.length > 0 && (
                            <div className={styles.field}>
                                <label htmlFor="gameTitle">Which {gameName} game</label>
                                <SearchSelect
                                    id="gameTitle"
                                    value={gameTitle}
                                    options={titles}
                                    onChange={(v) => setValue('gameTitle', v)}
                                    placeholder={`Choose a ${gameName} game`}
                                    searchPlaceholder={`Search ${gameName} games`}
                                />
                                {err('gameTitle')}
                            </div>
                        )}

                        {modes.length > 0 && (
                            <div className={styles.field}>
                                <label htmlFor="gameMode">Game mode</label>
                                <SearchSelect
                                    id="gameMode"
                                    value={gameMode}
                                    options={modes}
                                    onChange={(v) => setValue('gameMode', v)}
                                    placeholder="Choose a mode"
                                    searchPlaceholder="Search modes"
                                />
                                {err('gameMode')}
                            </div>
                        )}

                        {rulesets.length > 0 && (
                            <div className={styles.field}>
                                <label htmlFor="ruleset">Ruleset</label>
                                <SearchSelect
                                    id="ruleset"
                                    value={ruleset?.key ?? ''}
                                    options={rulesets}
                                    onChange={(v) => setValue('ruleset', v)}
                                    placeholder="Choose a ruleset"
                                    searchPlaceholder="Search rulesets"
                                />
                                {err('ruleset')}
                                <p className={styles.fieldHint}>
                                    {ruleset ? (
                                        <>
                                            Players see this ruleset on your event.{' '}
                                            <a
                                                href={ruleset.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={styles.externalLink}
                                            >
                                                Read the {ruleset.name} rules ↗
                                            </a>
                                        </>
                                    ) : (
                                        'Your event is played under an official ruleset, exactly as published.'
                                    )}
                                </p>
                            </div>
                        )}

                        <div className={styles.fieldRow}>
                            <div className={styles.field}>
                                <label htmlFor="date">Start date</label>
                                <input
                                    id="date"
                                    type="date"
                                    className={styles.input}
                                    value={form.date}
                                    onChange={set('date')}
                                />
                            </div>
                            <div className={styles.field}>
                                <label htmlFor="time">Start time</label>
                                <input
                                    id="time"
                                    type="time"
                                    className={styles.input}
                                    value={form.time}
                                    onChange={set('time')}
                                />
                            </div>
                        </div>

                        {isLan && (
                            <div className={styles.field}>
                                <label htmlFor="venue">Venue / address</label>
                                <input
                                    id="venue"
                                    className={styles.input}
                                    value={form.venue}
                                    onChange={set('venue')}
                                    placeholder="Venue name, city"
                                />
                                {err('venue')}
                            </div>
                        )}

                        {!isLan && (
                            <div className={styles.field}>
                                <span className={styles.fieldLabel}>Platforms</span>
                                <div className={styles.segmented} role="radiogroup" aria-label="Platforms">
                                    {Object.entries(PLATFORMS).map(([value, label]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            role="radio"
                                            aria-checked={form.platform === value}
                                            className={`${styles.segment} ${form.platform === value ? styles.segmentActive : ''}`}
                                            onClick={() => setValue('platform', value)}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className={styles.field}>
                            <span className={styles.fieldLabel}>Restrictions (optional)</span>
                            {restrictions.map((r, i) => (
                                <div key={i} className={styles.restrictionRow}>
                                    <input
                                        className={styles.input}
                                        value={r}
                                        maxLength={200}
                                        aria-label={`Restriction ${i + 1}`}
                                        onChange={(e) =>
                                            setRestrictions((list) =>
                                                list.map((x, j) => (j === i ? e.target.value : x)),
                                            )
                                        }
                                        placeholder="e.g. No snipers, controller only, NA servers"
                                    />
                                    <button
                                        type="button"
                                        className={`${styles.iconBtn} ${styles.removeBtn}`}
                                        aria-label="Remove restriction"
                                        onClick={() => setRestrictions((list) => list.filter((_, j) => j !== i))}
                                    >
                                        <FaTrash />
                                    </button>
                                </div>
                            ))}
                            {restrictions.length < MAX_RESTRICTIONS && (
                                <button
                                    type="button"
                                    className={`${styles.ghostBtn} ${styles.smallBtn}`}
                                    onClick={() => setRestrictions((list) => [...list, ''])}
                                >
                                    <FaPlus /> Add a restriction
                                </button>
                            )}
                            {err('restrictions')}
                        </div>
                    </section>

                    <section className={`${styles.card} ${styles.form}`}>
                        <h2 className={styles.sectionTitle}>Format</h2>
                        <div className={styles.formatGrid} role="radiogroup" aria-label="Format">
                            {formats.map((f) => (
                                <button
                                    key={f.key}
                                    type="button"
                                    role="radio"
                                    aria-checked={form.format === f.key}
                                    className={`${styles.formatCard} ${form.format === f.key ? styles.formatCardActive : ''}`}
                                    onClick={() => setValue('format', f.key)}
                                >
                                    <strong>{f.label}</strong>
                                    <span>{f.description}</span>
                                </button>
                            ))}
                        </div>

                        <div className={styles.fieldRow}>
                            <div className={styles.field}>
                                <label htmlFor="bestOf">Matches are best of</label>
                                <select
                                    id="bestOf"
                                    className={styles.select}
                                    value={form.bestOf}
                                    onChange={set('bestOf')}
                                >
                                    {BEST_OF.map((b) => (
                                        <option key={b} value={b}>
                                            Best of {b}
                                        </option>
                                    ))}
                                </select>
                                {hasFinal && (
                                    <>
                                        <label className={styles.checkRow} style={{ marginTop: '.5rem' }}>
                                            <input
                                                type="checkbox"
                                                checked={form.differentFinals}
                                                onChange={set('differentFinals')}
                                            />{' '}
                                            Finals are a different best of
                                        </label>
                                        {form.differentFinals && (
                                            <select
                                                id="finalBestOf"
                                                aria-label="Finals best of"
                                                className={styles.select}
                                                style={{ marginTop: '.5rem' }}
                                                value={form.finalBestOf}
                                                onChange={set('finalBestOf')}
                                            >
                                                {BEST_OF.map((b) => (
                                                    <option key={b} value={b}>
                                                        Finals: best of {b}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                        {err('finalBestOf')}
                                    </>
                                )}
                            </div>
                            <div className={styles.field}>
                                <label htmlFor="maxEntrants">Max {unit}</label>
                                <input
                                    id="maxEntrants"
                                    type="number"
                                    min={2}
                                    step={1}
                                    inputMode="numeric"
                                    className={styles.input}
                                    value={form.uncapped ? '' : form.maxEntrants}
                                    onChange={set('maxEntrants')}
                                    disabled={form.uncapped}
                                    placeholder={form.uncapped ? 'No cap' : 'e.g. 32'}
                                />
                                <label className={styles.checkRow} style={{ marginTop: '.5rem' }}>
                                    <input type="checkbox" checked={form.uncapped} onChange={set('uncapped')} /> No cap
                                </label>
                                {err('maxEntrants')}
                            </div>
                        </div>

                        <div className={styles.field}>
                            <label className={styles.checkRow}>
                                <input type="checkbox" checked={form.useMin} onChange={set('useMin')} /> Set a minimum
                                number of {unit}
                            </label>
                            {form.useMin && (
                                <input
                                    id="minEntrants"
                                    type="number"
                                    min={2}
                                    step={1}
                                    inputMode="numeric"
                                    className={styles.input}
                                    style={{ maxWidth: '10rem', marginTop: '.5rem' }}
                                    aria-label={`Minimum ${unit}`}
                                    value={form.minEntrants}
                                    onChange={set('minEntrants')}
                                />
                            )}
                            <p className={styles.fieldHint}>
                                Players see this on the event page, so they know it needs at least this many to run.
                            </p>
                            {err('minEntrants')}
                        </div>

                        <div className={styles.field}>
                            <label htmlFor="noShowMinutes">No-show timer in minutes (optional)</label>
                            <input
                                id="noShowMinutes"
                                type="number"
                                min={0}
                                step={1}
                                inputMode="numeric"
                                className={styles.input}
                                style={{ maxWidth: '10rem' }}
                                value={form.noShowOff ? '' : form.noShowMinutes}
                                onChange={set('noShowMinutes')}
                                disabled={form.noShowOff}
                                placeholder={form.noShowOff ? 'Off' : ''}
                            />
                            <label className={styles.checkRow} style={{ marginTop: '.5rem' }}>
                                <input type="checkbox" checked={form.noShowOff} onChange={set('noShowOff')} /> Don't use
                                a no-show timer
                            </label>
                            <p className={styles.fieldHint}>
                                {form.noShowOff
                                    ? 'Players won\'t see a "Report No Show" button.'
                                    : 'Players can "Report No Show" this long after the event starts. You decide what happens next.'}
                            </p>
                            {err('noShowMinutes')}
                        </div>
                    </section>

                    <section className={`${styles.card} ${styles.form}`}>
                        <h2 className={styles.sectionTitle}>Details players will see</h2>
                        <div className={styles.field}>
                            <label htmlFor="description">Description</label>
                            <textarea
                                id="description"
                                className={styles.textarea}
                                value={form.description}
                                onChange={set('description')}
                                maxLength={1000}
                            />
                        </div>
                    </section>

                    <section className={`${styles.card} ${styles.form}`}>
                        <h2 className={styles.sectionTitle}>Sign-up form</h2>
                        <p className={styles.blurb} style={{ margin: 0 }}>
                            Everyone who signs up fills this in, free or paid, so you can see exactly who joined. You'll
                            find their answers on the Entrants tab.
                        </p>
                        <div>
                            <span className={styles.fieldLabel}>Ask each player for</span>
                            <div className={styles.pillGrid}>
                                <span className={`${styles.pill} ${styles.pillOn} ${styles.pillLocked}`}>
                                    Gamertag (always)
                                </span>
                                {PLAYER_FIELD_OPTIONS.map((f) => (
                                    <button
                                        key={f}
                                        type="button"
                                        aria-pressed={signupForm.playerFields.includes(f)}
                                        className={`${styles.pill} ${signupForm.playerFields.includes(f) ? styles.pillOn : ''}`}
                                        onClick={() => togglePlayerField(f)}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>
                            {form.teamSize !== '1v1' && (
                                <p className={styles.fieldHint}>
                                    Team passes also ask for a team name and captain, and collect these for all{' '}
                                    {form.teamSize.split('v')[0]} players.
                                </p>
                            )}
                        </div>

                        <div>
                            <span className={styles.fieldLabel}>Extra questions</span>
                            {signupForm.questions.map((q, i) => (
                                <div key={i} className={styles.questionRow}>
                                    <input
                                        className={styles.input}
                                        value={q.label}
                                        onChange={(e) => setQuestion(i, 'label', e.target.value)}
                                        placeholder="Question"
                                        aria-label="Question"
                                    />
                                    <select
                                        className={styles.select}
                                        value={q.type}
                                        onChange={(e) => setQuestion(i, 'type', e.target.value)}
                                        aria-label="Answer type"
                                    >
                                        <option value="text">Short answer</option>
                                        <option value="select">Dropdown</option>
                                    </select>
                                    <label className={styles.checkRow}>
                                        <input
                                            type="checkbox"
                                            checked={q.required}
                                            onChange={(e) => setQuestion(i, 'required', e.target.checked)}
                                        />{' '}
                                        Required
                                    </label>
                                    <button
                                        type="button"
                                        className={`${styles.iconBtn} ${styles.removeBtn}`}
                                        onClick={() =>
                                            setSignup(
                                                'questions',
                                                signupForm.questions.filter((_, j) => j !== i),
                                            )
                                        }
                                        aria-label="Remove question"
                                    >
                                        <FaTrash />
                                    </button>
                                    {q.type === 'select' && (
                                        <input
                                            className={`${styles.input} ${styles.questionOptions}`}
                                            value={q.options}
                                            onChange={(e) => setQuestion(i, 'options', e.target.value)}
                                            placeholder="Options, separated by commas"
                                            aria-label="Dropdown options"
                                        />
                                    )}
                                </div>
                            ))}
                            <button
                                type="button"
                                className={`${styles.ghostBtn} ${styles.smallBtn}`}
                                onClick={() => setSignup('questions', [...signupForm.questions, blankQuestion()])}
                            >
                                <FaPlus /> Add a question
                            </button>
                        </div>

                        <div>
                            <label className={styles.fieldLabel} htmlFor="admin-picker">
                                Event admins (optional)
                            </label>
                            <p className={styles.fieldHint} style={{ marginTop: 0 }}>
                                Invite players to help run this event. They get an invite in their notifications, and
                                once they accept they can manage it like you can.
                            </p>
                            <PlayerPicker id="admin-picker" selected={admins} onChange={setAdmins} />
                        </div>
                    </section>

                    <section className={`${styles.card} ${styles.form}`}>
                        <h2 className={styles.sectionTitle}>Entry fee & prize</h2>
                        <div className={styles.segmented} role="radiogroup" aria-label="Entry fee">
                            {[
                                ['free', 'Free entry'],
                                ['wallet', 'Entry fee (uSync wallets)'],
                                ['passes', 'Sell passes'],
                            ].map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={form.payMode === value}
                                    className={`${styles.segment} ${form.payMode === value ? styles.segmentActive : ''}`}
                                    onClick={() => {
                                        setValue('payMode', value);
                                        if (value === 'free' && money.prize === 'entry_funded')
                                            setMoneyField('prize', 'none');
                                    }}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        {form.payMode === 'wallet' && (
                            <div className={styles.field}>
                                <label htmlFor="entryFee">Entry fee per player</label>
                                <div className={styles.money} style={{ maxWidth: '12rem' }}>
                                    <span>$</span>
                                    <input
                                        id="entryFee"
                                        className={styles.input}
                                        inputMode="decimal"
                                        value={money.fee}
                                        onChange={(e) => setMoneyField('fee', e.target.value)}
                                        placeholder="5.00"
                                    />
                                </div>
                                <p className={styles.fieldHint}>
                                    Paid from players' uSync wallets when their team signs up
                                    {form.teamSize !== '1v1' ? ` (${form.teamSize.split('v')[0]} players a team)` : ''}.
                                    Refunded if they unregister before the bracket is posted, or if you cancel.
                                </p>
                                {err('fee')}
                            </div>
                        )}

                        {form.payMode !== 'passes' && (
                            <div className={styles.field}>
                                <span className={styles.fieldLabel}>Prize money</span>
                                <div className={styles.segmented} role="radiogroup" aria-label="Prize money">
                                    {[
                                        ['none', 'None'],
                                        ['guaranteed', 'Guaranteed by me'],
                                        ...(form.payMode === 'wallet' ? [['entry_funded', 'From entry fees']] : []),
                                    ].map(([value, label]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            role="radio"
                                            aria-checked={money.prize === value}
                                            className={`${styles.segment} ${money.prize === value ? styles.segmentActive : ''}`}
                                            onClick={() => setMoneyField('prize', value)}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                                {err('prize')}
                            </div>
                        )}

                        {form.payMode !== 'passes' && money.prize === 'none' && (
                            <div className={styles.field}>
                                <label htmlFor="prize">Prize description (optional)</label>
                                <input
                                    id="prize"
                                    className={styles.input}
                                    value={form.prize}
                                    onChange={set('prize')}
                                    placeholder="e.g. Bragging rights, a trophy"
                                />
                            </div>
                        )}

                        {form.payMode !== 'passes' && money.prize === 'guaranteed' && (
                            <div className={styles.field}>
                                <label htmlFor="guarantee">Guaranteed prize pool</label>
                                <div className={styles.money} style={{ maxWidth: '12rem' }}>
                                    <span>$</span>
                                    <input
                                        id="guarantee"
                                        className={styles.input}
                                        inputMode="numeric"
                                        value={money.guarantee}
                                        onChange={(e) => setMoneyField('guarantee', e.target.value)}
                                        placeholder="100"
                                    />
                                </div>
                                <p className={styles.fieldHint}>
                                    Taken from your uSync wallet when sign-ups open (as soon as you create this event)
                                    and held for the event; it comes back if you cancel.{' '}
                                    {form.payMode === 'wallet'
                                        ? `You keep the entry fees after uSync's ${DEFAULT_PLATFORM_FEE_BPS / 100}%.`
                                        : ''}
                                    {wallet && <> Your wallet: {formatMoney(wallet.totalCents)}.</>}
                                    {wallet && parseMoneyInput(money.guarantee) > wallet.totalCents && (
                                        <>
                                            {' '}
                                            <Link to="/profile#wallet">Add funds</Link> first.
                                        </>
                                    )}
                                </p>
                                {maxEventPool?.prizePool > 0 && (
                                    <p className={styles.fieldHint}>
                                        Prize pool {formatMoney(maxEventPool.prizePool)}, fixed however many {unit}{' '}
                                        enter.
                                        {previewFeeCents > 0 && (
                                            <>
                                                {' '}
                                                With {previewEntrants} {unit} entered:{' '}
                                                {formatMoney(maxEventPool.eventPool)} paid in, Platform Fee{' '}
                                                {formatMoney(maxEventPool.platformFee)}, you{' '}
                                                {formatMoney(maxEventPool.hostCut)}.
                                            </>
                                        )}
                                    </p>
                                )}
                                {err('guarantee')}
                            </div>
                        )}

                        {form.payMode === 'wallet' && money.prize === 'entry_funded' && (
                            <div className={styles.field}>
                                <label htmlFor="hostCut">Your cut of the entry fees (%)</label>
                                <input
                                    id="hostCut"
                                    type="number"
                                    min={0}
                                    max={50}
                                    step={1}
                                    className={styles.input}
                                    style={{ maxWidth: '8rem' }}
                                    value={money.hostCut}
                                    onChange={(e) => setMoneyField('hostCut', e.target.value)}
                                />
                                <p className={styles.fieldHint}>
                                    uSync takes {DEFAULT_PLATFORM_FEE_BPS / 100}% of the entry fees, then you take this
                                    much of what's left (0-50%). The rest is the prize pool.
                                    {maxEventPool && previewFeeCents > 0 && (
                                        <>
                                            {' '}
                                            With {previewEntrants} {unit} entered: {formatMoney(maxEventPool.eventPool)}{' '}
                                            paid in, Platform Fee {formatMoney(maxEventPool.platformFee)}, you{' '}
                                            {formatMoney(maxEventPool.hostCut)}, prize pool{' '}
                                            {formatMoney(maxEventPool.prizePool)}.
                                        </>
                                    )}
                                </p>
                                {err('hostCut')}
                            </div>
                        )}

                        {form.payMode !== 'passes' && money.prize !== 'none' && (
                            <div className={styles.field}>
                                <label htmlFor="placements">Placements paid</label>
                                <select
                                    id="placements"
                                    className={styles.select}
                                    style={{ maxWidth: '10rem' }}
                                    value={money.placements}
                                    onChange={(e) => setPlacements(Number(e.target.value))}
                                >
                                    {Array.from({ length: MAX_PLACEMENTS }, (_, i) => i + 1).map((n) => (
                                        <option key={n} value={n}>
                                            {n === 1 ? 'Winner takes all' : `Top ${n}`}
                                        </option>
                                    ))}
                                </select>
                                <div style={{ marginTop: '.6rem' }}>
                                    {money.split.map((share, i) => (
                                        <div key={i} className={styles.payoutRow}>
                                            <span>{ordinal(i + 1)}</span>
                                            <input
                                                className={styles.input}
                                                type="number"
                                                min={1}
                                                max={100}
                                                step={1}
                                                value={share}
                                                onChange={(e) => setShare(i, e.target.value)}
                                                aria-label={`${ordinal(i + 1)} placement percent`}
                                            />
                                            <span className={styles.muted}>%</span>
                                            {maxEventPool?.prizePool > 0 && maxEventPool.placements[i] && (
                                                <span className={styles.muted}>
                                                    {formatMoney(maxEventPool.placements[i].cents)}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <p className={styles.fieldHint}>
                                    Each placement's share of the prize pool. A team's share is split equally between
                                    the players who played for it.
                                    {money.prize === 'entry_funded' &&
                                        maxEventPool?.prizePool > 0 &&
                                        ` Amounts are for the max prize pool, with ${previewEntrants} ${unit} entered.`}
                                </p>
                                {err('split')}
                            </div>
                        )}

                        {form.payMode === 'passes' && (
                            <div className={styles.paymentPortal}>
                                <p className={styles.blurb}>
                                    We'll create a payment portal for this event, like our existing event pass pages.
                                    Players pay with Stripe when they sign up, and uSync adds a{' '}
                                    {DEFAULT_PLATFORM_FEE_BPS / 100}% Platform Fee on top of your price, so you keep the
                                    full price.
                                </p>

                                <div className={styles.field}>
                                    <label htmlFor="notifyEmail">Email for new sign-ups</label>
                                    <input
                                        id="notifyEmail"
                                        type="email"
                                        className={styles.input}
                                        value={payments.notifyEmail}
                                        onChange={(e) => setPay('notifyEmail', e.target.value)}
                                        placeholder="you@example.com"
                                    />
                                    <p className={styles.fieldHint}>
                                        We email you here each time someone pays to sign up. Entry fees are collected by
                                        uSync and paid out to you separately.
                                    </p>
                                    {err('notifyEmail')}
                                </div>

                                <div>
                                    <span className={styles.fieldLabel}>Passes</span>
                                    {payments.tiers.map((tier, i) => (
                                        <div key={i} className={styles.tierRow}>
                                            <input
                                                className={styles.input}
                                                value={tier.name}
                                                onChange={(e) => setTier(i, 'name', e.target.value)}
                                                placeholder="Pass name"
                                                aria-label="Pass name"
                                            />
                                            <div className={styles.money}>
                                                <span>$</span>
                                                <input
                                                    className={styles.input}
                                                    type="number"
                                                    min={0}
                                                    step="0.01"
                                                    value={tier.price}
                                                    onChange={(e) => setTier(i, 'price', e.target.value)}
                                                    placeholder="Price"
                                                    aria-label="Price"
                                                />
                                            </div>
                                            <input
                                                className={styles.input}
                                                type="number"
                                                min={1}
                                                step={1}
                                                value={tier.capacity}
                                                onChange={(e) => setTier(i, 'capacity', e.target.value)}
                                                placeholder="Limit (optional)"
                                                aria-label="How many can be sold"
                                            />
                                            <button
                                                type="button"
                                                className={`${styles.iconBtn} ${styles.removeBtn}`}
                                                disabled={payments.tiers.length === 1}
                                                onClick={() =>
                                                    setPay(
                                                        'tiers',
                                                        payments.tiers.filter((_, j) => j !== i),
                                                    )
                                                }
                                                aria-label="Remove pass"
                                            >
                                                <FaTrash />
                                            </button>
                                            {parseMoneyInput(tier.price) > 0 && (
                                                <PassPricePreview priceCents={parseMoneyInput(tier.price)} />
                                            )}
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        className={`${styles.ghostBtn} ${styles.smallBtn}`}
                                        onClick={() => setPay('tiers', [...payments.tiers, blankTier()])}
                                    >
                                        <FaPlus /> Add another pass
                                    </button>
                                    {err('tiers')}
                                </div>

                                <div className={styles.field}>
                                    <label htmlFor="prizePaid">Prize (optional)</label>
                                    <input
                                        id="prizePaid"
                                        className={styles.input}
                                        value={form.prize}
                                        onChange={set('prize')}
                                        placeholder="e.g. 70% of the pot to 1st"
                                    />
                                </div>
                            </div>
                        )}
                    </section>

                    {submitted && hasErrors && <p className={styles.fieldError}>Fix the highlighted fields above.</p>}
                    <div className={styles.formActions}>
                        <Link to={backTo} className={styles.ghostBtn}>
                            Cancel
                        </Link>
                        <button type="submit" className={styles.primaryBtn} disabled={saving}>
                            {saving ? 'Creating…' : 'Create event'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
