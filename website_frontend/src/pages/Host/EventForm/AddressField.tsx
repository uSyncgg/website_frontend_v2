import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { US_STATES } from 'data/unitedStates';
import { searchAddresses } from 'services/addresses';
import type { AddressMatch } from 'services/addresses';
import { getApiErrorMessage, getFieldErrors, isRateLimited } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { apiErrorStatus, isUnanswered } from 'utils/apiErrorStatus';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventFields } from './EventFieldsContext';
import { MAX_ADDRESS_LENGTH, MAX_CITY_LENGTH, pickedMatch, startTimezone } from './eventForm';
import { focusField, SelectField, TextField, useFieldProblem } from './fields';
import { TimezoneField } from './TimezoneField';

type Search =
    | { state: 'none' }
    | { state: 'searching' }
    /** `address` is the one searched for, which a pick has to send. */
    | { state: 'found'; address: string; matches: AddressMatch[] }
    | { state: 'failed'; problem: AddressProblem };

/** `isDown` is when the host can enter the place by hand instead. */
export type AddressProblem = { message: string; isDown: boolean };

/** Keeps the match picked for an address. Null once it's kept, or else why it isn't. */
export type PickMatch = (match: AddressMatch, address: string) => Promise<AddressProblem | null>;

/**
 * Where a LAN or convention is held: an address the host searches for and picks a match of, or else
 * its city, state and timezone by hand. `onPick` decides what keeping a match means, and `isPickOnly` leaves
 * out entering it by hand.
 */
export const AddressField = ({ onPick, isPickOnly = false }: { onPick: PickMatch; isPickOnly?: boolean }) => {
    const { form, edit, problems } = useEventFields();
    const match = pickedMatch(form);
    // One that's only sent with everything else can still turn out to be gone, or the search down.
    const isPickRefused = !!match && !!problems.reference;
    // Until there's a timezone the start can't be focused, so a link to it leads to what unlocks it.
    const { controlProps, problem } = useFieldProblem(
        'address',
        'reference',
        ...(startTimezone(form) ? [] : ['startsAt' as const]),
    );
    const { search, pickProblem, picking, find, pick, reset } = useAddressSearch(onPick, isPickOnly);
    const [hasLostPick, setHasLostPick] = useState(false);
    const [isOpenedByHand, setIsOpenedByHand] = useState(form.city !== '' || form.state !== '');

    const isByHand = !match && isOpenedByHand;
    const canEnterByHand =
        !isPickOnly &&
        (isPickRefused ||
            (!match &&
                !isByHand &&
                (search.state === 'found' ||
                    (search.state === 'failed' && search.problem.isDown) ||
                    !!pickProblem?.isDown)));
    const needsSearch = !match && !isByHand && search.state === 'none' && form.address.trim() !== '';

    const changeAddress = (address: string) => {
        if (match) setHasLostPick(true);
        reset();
        edit({ address });
    };
    const findOnEnter = (event: KeyboardEvent) => {
        if (event.key !== 'Enter') return;
        // Enter would press Next.
        event.preventDefault();
        void find();
    };
    const enterByHand = () => {
        // Rendered at once, as the button that had the focus goes away.
        flushSync(() => {
            setIsOpenedByHand(true);
            if (isPickRefused) edit({ addressPick: null });
        });
        focusField('city');
    };
    const pickAndClose = async (picked: AddressMatch, address: string) => {
        if (!(await pick(picked, address))) return;
        setHasLostPick(false);
        setIsOpenedByHand(false);
        focusField('address');
    };

    return (
        <div>
            <div className={hostStyles.field}>
                <label htmlFor={controlProps.id}>Address</label>
                <div className={styles.addressRow}>
                    <input
                        {...controlProps}
                        type="text"
                        className={hostStyles.input}
                        value={form.address}
                        // A pick is for the address as it was searched for.
                        readOnly={picking !== null}
                        onChange={(event) => changeAddress(event.target.value)}
                        onKeyDown={findOnEnter}
                        placeholder="Street, city and state"
                        maxLength={MAX_ADDRESS_LENGTH}
                        autoComplete="off"
                    />
                    <button
                        type="button"
                        className={hostStyles.secondaryBtn}
                        disabled={form.address.trim() === '' || search.state === 'searching' || picking !== null}
                        onClick={() => void find()}
                    >
                        {search.state === 'searching' ? 'Finding…' : 'Find'}
                    </button>
                </div>
                <p className={hostStyles.fieldHint}>In the United States only. {pinText(match, isByHand)}</p>
                {problem}
            </div>
            <div role="status" className={styles.addressStatus}>
                {match && (
                    <p>
                        <strong>Picked:</strong> {match.address}
                    </p>
                )}
                {needsSearch && (
                    <p>
                        {hasLostPick
                            ? 'The address changed, so its match was cleared. Press Find to search again.'
                            : 'Press Find, then pick the right match.'}
                    </p>
                )}
                {search.state === 'found' && search.matches.length === 0 && (
                    <p>
                        We couldn't find that address. Check it for typos
                        {isPickOnly ? '.' : ', or enter the city, state and timezone yourself.'}
                    </p>
                )}
            </div>
            {search.state === 'failed' && <Problem message={search.problem.message} />}
            {pickProblem && <Problem message={pickProblem.message} />}
            {search.state === 'found' && search.matches.length > 0 && (
                <Matches
                    matches={search.matches}
                    picking={picking}
                    onPick={(picked) => void pickAndClose(picked, search.address)}
                />
            )}
            {canEnterByHand && (
                <p className={styles.byHand}>
                    <button
                        type="button"
                        className={hostStyles.linkBtn}
                        disabled={picking !== null}
                        onClick={enterByHand}
                    >
                        Enter the city, state and timezone yourself
                    </button>
                </p>
            )}
            {isByHand && <PlaceByHand />}
        </div>
    );
};

const pinText = (match: { exact: boolean | null } | null, isByHand: boolean): string => {
    if (isByHand) return "The map will show the city, as this address wasn't matched.";
    if (match?.exact === null) return '';
    if (match && !match.exact) {
        return "This match isn't an exact address, so the map pin will be approximate. For an exact pin, try a more complete address.";
    }
    return 'The map will show this exact location to everyone.';
};

const searchDown = (isPickOnly: boolean): AddressProblem => ({
    message: `The address search is down right now, so this says nothing about your address. Try again later${
        isPickOnly ? '.' : ', or enter the city, state and timezone yourself.'
    }`,
    isDown: true,
});

/** Why searching for an address, or picking one of the matches, failed. `isPickOnly` is as for AddressField. */
export const addressProblem = (error: unknown, { isPickOnly = false } = {}): AddressProblem => {
    if (isRateLimited(error)) {
        return { message: "You're searching too often. Wait a moment, then try again.", isDown: false };
    }
    return isUnanswered(error) ? searchDown(isPickOnly) : { message: getApiErrorMessage(error), isDown: false };
};

/**
 * The problems with fields that saving a held pick was refused for. The API looks the match up again, and says 503
 * for nothing else.
 */
export const refusedPick = (error: unknown, options?: { isPickOnly: boolean }): FieldError[] =>
    apiErrorStatus(error) === 503
        ? [{ field: 'reference', message: addressProblem(error, options).message }]
        : getFieldErrors(error);

const useAddressSearch = (onPick: PickMatch, isPickOnly: boolean) => {
    const { form } = useEventFields();
    const [search, setSearch] = useState<Search>({ state: 'none' });
    const [pickProblem, setPickProblem] = useState<AddressProblem | null>(null);
    /** The reference of the match being kept. */
    const [picking, setPicking] = useState<string | null>(null);
    const latestSearch = useRef(0);
    useEffect(
        () => () => {
            latestSearch.current += 1;
        },
        [],
    );

    const reset = () => {
        latestSearch.current += 1;
        setSearch({ state: 'none' });
        setPickProblem(null);
    };

    const find = async () => {
        const address = form.address.trim();
        if (!address || search.state === 'searching' || picking !== null) return;
        reset();
        const thisSearch = latestSearch.current;
        setSearch({ state: 'searching' });
        const found = await searchAddresses(address).then(
            (matches): Search => ({ state: 'found', address, matches }),
            (error: unknown): Search => ({ state: 'failed', problem: addressProblem(error, { isPickOnly }) }),
        );
        // The address changed meanwhile.
        if (thisSearch === latestSearch.current) setSearch(found);
    };

    /** Whether the match was kept. */
    const pick = async (match: AddressMatch, address: string): Promise<boolean> => {
        setPicking(match.reference);
        setPickProblem(null);
        const problem = await onPick(match, address);
        setPicking(null);
        setPickProblem(problem);
        if (!problem) reset();
        return !problem;
    };

    return { search, pickProblem, picking, find, pick, reset };
};

const Problem = ({ message }: { message: string }) => (
    <p className={hostStyles.fieldError} role="alert">
        {message}
    </p>
);

type MatchesProps = { matches: AddressMatch[]; picking: string | null; onPick: (match: AddressMatch) => void };

const Matches = ({ matches, picking, onPick }: MatchesProps) => (
    <div className={styles.matches}>
        <p id="address-matches" className={hostStyles.fieldLabel}>
            Pick the right one
        </p>
        <ul aria-labelledby="address-matches">
            {matches.map((match) => (
                <li key={match.reference}>
                    <button type="button" disabled={picking !== null} onClick={() => onPick(match)}>
                        {match.address}
                        {!match.exact && <span> Approximate pin</span>}
                        {picking === match.reference && <span> Saving…</span>}
                    </button>
                </li>
            ))}
        </ul>
        <p className={hostStyles.fieldHint}>
            Search results ©{' '}
            <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className={hostStyles.externalLink}
            >
                OpenStreetMap
            </a>{' '}
            contributors
        </p>
    </div>
);

const PlaceByHand = () => {
    const { form, edit } = useEventFields();
    return (
        <div className={`${hostStyles.fieldRow} ${styles.byHand}`}>
            <TextField
                field="city"
                label="City"
                value={form.city}
                onChange={(city) => edit({ city })}
                maxLength={MAX_CITY_LENGTH}
            />
            <SelectField
                field="state"
                label="State"
                value={form.state}
                onChange={(state) => edit({ state })}
                placeholder="Choose a state"
                options={US_STATES.map(({ code, name }) => ({ value: code, label: name }))}
            />
            <TimezoneField value={form.venueTimezone} onChange={(venueTimezone) => edit({ venueTimezone })} />
        </div>
    );
};
