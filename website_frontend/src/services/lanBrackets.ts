import apiClient from './apiClient';
import type { ApiResponse, ApiSchema } from 'types/api';
import {
    checked,
    isArrayOf,
    isBoolean,
    isNumber,
    isNumberOrNull,
    isObject,
    isRecordOf,
    isString,
    isStringOrNull,
} from 'utils/responseGuards';

// Creating and running a listed LAN's bracket: its settings, entrants and playoff, for its owner, its event admins and uSync staff. The
// backend decides who may. Everything else about it goes through services/brackets, as a hosted event's does.

/** Says nothing about who bought an entrant's pass: only the staff pass page does. */
export type LanEntrant = ApiSchema<'LanEntrantOut'>;
export type LanEntrants = ApiSchema<'LanEntrantsOut'>;
export type EntrantSource = LanEntrant['source'];
type EntrantToAdd = ApiSchema<'StaffPassEntrantAdd'>;
export type EntrantChange = ApiSchema<'StaffPassEntrantChange'>;

/** Each change answers with the whole list. */
export type EntrantRequests = {
    load: () => Promise<LanEntrants>;
    add: (entrant: EntrantToAdd) => Promise<LanEntrants>;
    change: (entrantId: string, change: EntrantChange) => Promise<LanEntrants>;
    remove: (entrantId: string) => Promise<LanEntrants>;
};

type BracketStatus = LanEntrants['status'];
const BRACKET_STATUSES = ['draft', 'published', 'complete'] as const satisfies readonly BracketStatus[];

export type PlayoffStandingsRow = ApiSchema<'StaffPlayoffStandingsRow'>;
export type PlayoffGroup = ApiSchema<'StaffPlayoffGroup'>;
export type PlayoffTie = ApiSchema<'StaffPlayoffTie'>;
export type PlayoffRematch = ApiSchema<'StaffPlayoffRematch'>;
export type PlayoffPreviewOut = ApiSchema<'StaffPlayoffPreviewOut'>;
export type PlayoffCheckOut = ApiSchema<'StaffPlayoffCheckOut'>;
export type PlayoffBuild = ApiSchema<'StaffPlayoffBuild'>;

// GET /brackets/{id}'s EventOut, as the playoff build and reset return it. Only the fields checked on the way in.
type PlayoffEntrant = Pick<ApiSchema<'EntrantOut'>, 'id' | 'name'>;
export type PlayoffEventOut = Pick<
    ApiSchema<'EventOut'>,
    | 'id'
    | 'name'
    | 'format'
    | 'formatLabel'
    | 'formatMinEntrants'
    | 'bestOf'
    | 'finalBestOf'
    | 'groupCount'
    | 'groupBestOf'
    | 'canManage'
    | 'listedLan'
    | 'bracket'
> & { entrants: PlayoffEntrant[] };

export const isBracketStatus = (value: unknown): value is BracketStatus =>
    BRACKET_STATUSES.some((status) => status === value);

const ENTRANT_SOURCES = ['pass_order', 'hand_added'] as const satisfies readonly EntrantSource[];
const isEntrantSource = (value: unknown): value is EntrantSource => ENTRANT_SOURCES.some((source) => source === value);

export const isLanEntrant = (value: unknown): value is LanEntrant =>
    isObject(value) &&
    isString(value.id) &&
    isEntrantSource(value.source) &&
    isString(value.name) &&
    isStringOrNull(value.purchased_name) &&
    isArrayOf(isString)(value.gamertags) &&
    isBoolean(value.excluded);

export const isPossibleDuplicate = (value: unknown): value is ApiSchema<'StaffPassPossibleDuplicate'> =>
    isObject(value) && isString(value.entrant_id) && isString(value.duplicate_of);

const isLanEntrants = (value: unknown): value is LanEntrants =>
    isObject(value) &&
    isBracketStatus(value.status) &&
    isNumber(value.team_size) &&
    isArrayOf(isLanEntrant)(value.entrants) &&
    isArrayOf(isPossibleDuplicate)(value.possible_duplicates);

export const isMatchState = (value: unknown): value is { state: string } => isObject(value) && isString(value.state);

const isPlayoffStandingsRow = (value: unknown): value is PlayoffStandingsRow =>
    isObject(value) &&
    isString(value.id) &&
    isNumber(value.place) &&
    isNumber(value.played) &&
    isNumber(value.wins) &&
    isNumber(value.losses) &&
    isNumber(value.diff) &&
    isBoolean(value.tied);

const isPlayoffGroup = (value: unknown): value is PlayoffGroup =>
    isObject(value) && isString(value.name) && isArrayOf(isPlayoffStandingsRow)(value.standings);

const isPlayoffTie = (value: unknown): value is PlayoffTie =>
    isObject(value) && isArrayOf(isString)(value.entrants) && isStringOrNull(value.group) && isNumber(value.place);

const isPlayoffRematch = (value: unknown): value is PlayoffRematch =>
    isObject(value) && isArrayOf(isString)(value.entrants) && isString(value.group);

const isPlayoffPreview = (value: unknown): value is PlayoffPreviewOut =>
    isObject(value) &&
    isArrayOf(isPlayoffGroup)(value.groups) &&
    isArrayOf(isString)(value.winners) &&
    isArrayOf(isString)(value.losers) &&
    isArrayOf(isPlayoffTie)(value.ties) &&
    isArrayOf(isPlayoffRematch)(value.rematches);

const isPlayoffCheck = (value: unknown): value is PlayoffCheckOut =>
    isObject(value) && isArrayOf(isPlayoffRematch)(value.rematches);

export type LanBracketSettings = ApiSchema<'StaffPassBracketCreate'>;

/** Hosted event creation's formats plus those only a listed LAN's bracket has. Just what the form reads. */
export type BracketFormatOption = Pick<ApiSchema<'FormatMeta'>, 'key' | 'label' | 'hasFinal'>;

const isBracketFormatOption = (value: unknown): value is BracketFormatOption =>
    isObject(value) && isString(value.key) && isString(value.label) && isBoolean(value.hasFinal);

const isBracketFormats = (value: unknown): value is { formats: BracketFormatOption[] } =>
    isObject(value) && isArrayOf(isBracketFormatOption)(value.formats);

export const readBracketFormats = (response: { data: unknown }): BracketFormatOption[] =>
    checked(isBracketFormats, 'the bracket formats', response.data).formats;

export const getLanBracketFormats = () =>
    apiClient.get<ApiResponse<'/brackets/lan-formats', 'get'>>('/brackets/lan-formats').then(readBracketFormats);

/** As the LAN's owner. It can move the LAN's start, which is the bracket's. */
export const createLanBracket = (lanId: string, settings: LanBracketSettings) =>
    apiClient
        .post<ApiResponse<'/events/{event_id}/bracket', 'post'>>(
            `/events/${encodeURIComponent(lanId)}/bracket`,
            settings,
        )
        .then((response) => response.data);

const readEntrants = (response: { data: unknown }): LanEntrants =>
    checked(isLanEntrants, 'the entrants', response.data);

export const lanEntrantRequests = (publicId: string): EntrantRequests => {
    const url = `/brackets/${encodeURIComponent(publicId)}/lan-entrants`;
    const entrantUrl = (entrantId: string) => `${url}/${encodeURIComponent(entrantId)}`;
    return {
        load: () => apiClient.get<ApiResponse<'/brackets/{event_id}/lan-entrants', 'get'>>(url).then(readEntrants),
        add: (entrant) =>
            apiClient.post<ApiResponse<'/brackets/{event_id}/lan-entrants', 'post'>>(url, entrant).then(readEntrants),
        change: (entrantId, change) =>
            apiClient
                .patch<ApiResponse<'/brackets/{event_id}/lan-entrants/{entrant_id}', 'patch'>>(
                    entrantUrl(entrantId),
                    change,
                )
                .then(readEntrants),
        remove: (entrantId) =>
            apiClient
                .delete<ApiResponse<'/brackets/{event_id}/lan-entrants/{entrant_id}', 'delete'>>(entrantUrl(entrantId))
                .then(readEntrants),
    };
};

// The proposed playoff seeding of a listed LAN's Groups + Double Elimination bracket, from its final group standings.
// The backend refuses (409) while any group match has no result.
export const getPlayoffPreview = (publicId: string) =>
    apiClient
        .get<ApiResponse<'/brackets/{event_id}/bracket/playoff', 'get'>>(
            `/brackets/${encodeURIComponent(publicId)}/bracket/playoff`,
        )
        .then((response) => checked(isPlayoffPreview, 'the playoff preview', response.data));

// The winners round 1 group rematches a seeding staff are settling leads to, without building it. The backend refuses
// as it does the build (409, and 422 for seeds that differ from its proposal outside the flagged ties).
export const checkPlayoff = (publicId: string, body: PlayoffBuild) =>
    apiClient
        .post<ApiResponse<'/brackets/{event_id}/bracket/playoff/check', 'post'>>(
            `/brackets/${encodeURIComponent(publicId)}/bracket/playoff/check`,
            body,
        )
        .then((response) => checked(isPlayoffCheck, 'the playoff check', response.data));

const isPlayoffState = (value: unknown): value is ApiSchema<'PlayoffStateOut'> =>
    isObject(value) && isBoolean(value.built) && isBoolean(value.resettable);

const isEventBracket = (value: unknown): value is PlayoffEventOut['bracket'] =>
    value === null ||
    (isObject(value) &&
        isBracketStatus(value.status) &&
        isString(value.format) &&
        isArrayOf(isString)(value.seeds) &&
        isObject(value.built) &&
        isRecordOf(isMatchState)(value.matches) &&
        (value.playoff === null || isPlayoffState(value.playoff)));

const isEventEntrant = (value: unknown): value is PlayoffEntrant =>
    isObject(value) && isString(value.id) && isString(value.name);

const isPlayoffEvent = (value: unknown): value is PlayoffEventOut =>
    isObject(value) &&
    isString(value.id) &&
    isString(value.name) &&
    isString(value.format) &&
    isString(value.formatLabel) &&
    isNumber(value.formatMinEntrants) &&
    isNumber(value.bestOf) &&
    isNumberOrNull(value.finalBestOf) &&
    isNumberOrNull(value.groupCount) &&
    isNumberOrNull(value.groupBestOf) &&
    isBoolean(value.canManage) &&
    isBoolean(value.listedLan) &&
    isArrayOf(isEventEntrant)(value.entrants) &&
    isEventBracket(value.bracket);

// Builds the playoff bracket from the confirmed seeding and returns the event. The backend refuses (409) while a group
// match has no result or once it's built, and (422) seeds that differ from its proposal outside the flagged ties.
export const buildPlayoff = (publicId: string, body: PlayoffBuild) =>
    apiClient
        .post<ApiResponse<'/brackets/{event_id}/bracket/playoff', 'post'>>(
            `/brackets/${encodeURIComponent(publicId)}/bracket/playoff`,
            body,
        )
        .then((response) => checked(isPlayoffEvent, 'the event', response.data));

// Resets the playoff bracket (deletes its seeding and matches) so group results can change, and returns the event. The
// backend refuses (409) once a playoff match has a result.
export const resetPlayoff = (publicId: string) =>
    apiClient
        .delete<ApiResponse<'/brackets/{event_id}/bracket/playoff', 'delete'>>(
            `/brackets/${encodeURIComponent(publicId)}/bracket/playoff`,
        )
        .then((response) => checked(isPlayoffEvent, 'the event', response.data));
