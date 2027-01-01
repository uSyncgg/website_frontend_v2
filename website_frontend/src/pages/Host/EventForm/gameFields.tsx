import { fittingPicks, modesFor, useBracketMeta } from 'services/brackets';
import type { BracketMeta } from 'services/brackets';
import { PLATFORMS } from 'utils/hostEvents';
import { BEST_OF } from '../hostShared';
import { useEventFields } from './EventFieldsContext';
import { bestOfFor, gameOf, platformFor } from './eventForm';
import type { EventForm } from './eventForm';
import { ChoiceField, SelectField } from './fields';
import { keysIn } from './savedFields';
import { SummaryRow } from './SummaryRow';

// What a listed tournament and a hosted event both ask about the game and how it's played.

type Game = BracketMeta['games'][number];

/** The event's game with its titles, modes and rulesets. Undefined while they load, or without a game. */
export const useEventGame = (): Game | undefined => {
    const { form } = useEventFields();
    const meta = useBracketMeta();
    return meta?.games.find(({ key }) => key === gameOf(form));
};

/** Changes the event's type or game, and drops the picks the new game doesn't have. */
export const useChangeGame = () => {
    const { form, edit } = useEventFields();
    const meta = useBracketMeta();
    return (changes: Partial<Pick<EventForm, 'eventType' | 'game'>>) => {
        const game = gameOf({ ...form, ...changes });
        // Without a game yet, the picks may still fit the one that's picked next.
        const isSameGame = !game || game === gameOf(form);
        edit({
            ...changes,
            ...(isSameGame
                ? {}
                : fittingPicks(
                      meta?.games.find(({ key }) => key === game),
                      form,
                  )),
        });
    };
};

export const GameTitleField = ({ game }: { game: Game | undefined }) => {
    const { form, edit } = useEventFields();
    return (
        <SelectField
            field="gameTitle"
            label={game ? `Which ${game.name} game` : 'Which game'}
            value={form.gameTitle}
            onChange={(gameTitle) => edit(fittingPicks(game, { ...form, gameTitle }))}
            placeholder={game ? 'Choose a game' : 'Loading games…'}
            options={(game?.titles ?? []).map(({ key, name }) => ({ value: key, label: name }))}
        />
    );
};

export const GameModeField = ({ game, isOptional = false }: { game: Game | undefined; isOptional?: boolean }) => {
    const { form, edit } = useEventFields();
    const whenLoaded = isOptional ? 'No mode picked' : 'Choose a mode';
    return (
        <SelectField
            field="gameMode"
            label={isOptional ? 'Game mode (optional)' : 'Game mode'}
            value={form.gameMode}
            onChange={(gameMode) => edit({ gameMode })}
            placeholder={game ? whenLoaded : 'Loading modes…'}
            isOptional={isOptional}
            options={modesFor(game, form.gameTitle).map(({ key, name }) => ({ value: key, label: name }))}
        />
    );
};

export const BestOfField = () => {
    const { form, edit } = useEventFields();
    return (
        <SelectField
            field="bestOf"
            label="Matches are best of"
            value={bestOfFor(form)}
            onChange={(bestOf) => edit({ bestOf })}
            placeholder="Choose a best of"
            options={BEST_OF.map((count) => ({ value: String(count), label: bestOfLabel(String(count)) }))}
            labelOf={bestOfLabel}
        />
    );
};

const bestOfLabel = (count: string) => `Best of ${count}`;

export const PlatformField = () => {
    const { form, edit } = useEventFields();
    return (
        <ChoiceField
            field="platform"
            label="Platform"
            hint="PC is allowed unless you pick console only."
            value={pickedPlatform(form) ?? ''}
            onChange={(platform) => edit({ platform })}
            choices={PLATFORM_CHOICES}
        />
    );
};

export const GameTitleRow = ({ game }: { game: Game | undefined }) => {
    const { form } = useEventFields();
    const title = game?.titles.find(({ key }) => key === form.gameTitle);
    return <SummaryRow label="Game title">{title?.name ?? form.gameTitle}</SummaryRow>;
};

export const GameModeRow = ({ game }: { game: Game | undefined }) => {
    const { form } = useEventFields();
    const mode = game?.modes.find(({ key }) => key === form.gameMode);
    return <SummaryRow label="Game mode">{mode?.name ?? form.gameMode}</SummaryRow>;
};

export const PlatformRow = () => {
    const { form } = useEventFields();
    return <SummaryRow label="Platform">{PLATFORMS[pickedPlatform(form) ?? DEFAULT_PLATFORM]}</SummaryRow>;
};

// What the API publishes when none is picked.
const DEFAULT_PLATFORM = 'pc_allowed';

const PLATFORM_CHOICES = keysIn(PLATFORMS).map((value) => ({ value, label: PLATFORMS[value] }));

const pickedPlatform = (form: EventForm) => keysIn(PLATFORMS).find((platform) => platform === platformFor(form));
