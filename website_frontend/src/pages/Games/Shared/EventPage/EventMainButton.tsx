import { ExternalButton } from 'components';
import { bracketUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import { BracketLink } from '../LanBracketLink';
import styles from './EventPage.module.css';

type HostableEvent = Pick<ApiSchema<'LanInformationOut'>, 'hosting' | 'stage' | 'name' | 'url' | 'bracket_public_id'>;
/** Always listed, as a hosted league has no Event Page. */
type ListedLeague = Pick<ApiSchema<'LeaguesOut'>, 'stage' | 'name' | 'url'> & { hosting?: undefined };

type EventMainButtonProps = {
    event: HostableEvent | ListedLeague;
    /** Only for a listed LAN that sells its passes on uSync. */
    passes?: { url: string; onSale: boolean } | null;
};

/** The one thing to do next about an event, for its stage. Nothing once it's cancelled. */
export const EventMainButton = ({ event, passes = null }: EventMainButtonProps) => {
    const { stage, name, url } = event;
    if (stage === 'cancelled') return null;

    if (event.hosting === 'hosted') {
        const bracket = bracketUrl(bracketIdOf(event));
        return stage === 'registration' ? (
            <ExternalButton title="Register" path={bracket} host={name} />
        ) : (
            <ExternalButton title="View bracket" path={bracket} isJoin={false} />
        );
    }

    if (passes?.onSale) return <ExternalButton title="Get passes" path={passes.url} host={name} />;
    if (stage === 'upcoming' && passes) {
        // Never "Join Now": it would send players to the host's site as if they could enter there.
        return (
            <div className={styles.offSale}>
                <p>Passes aren't on sale right now</p>
                <VisitEventSite url={url} quiet />
            </div>
        );
    }
    if (stage === 'upcoming') return <ExternalButton title="Join Now" path={url} host={name} blank />;
    return <VisitEventSite url={url} quiet={stage === 'complete'} />;
};

/** A cancelled hosted event's way to its Bracket Page, which is behind the main button at every other stage. */
export const CancelledBracketLink = ({ event }: { event: HostableEvent }) =>
    event.hosting === 'hosted' && event.stage === 'cancelled' ? <BracketLink bracketId={bracketIdOf(event)} /> : null;

const VisitEventSite = ({ url, quiet }: { url: string; quiet: boolean }) => (
    <ExternalButton title="Visit event site" path={url} blank quiet={quiet} isJoin={false} />
);

const bracketIdOf = ({ name, bracket_public_id }: HostableEvent): string => {
    if (bracket_public_id === null) throw new Error(`The hosted event ${name} has no bracket to link to.`);
    return bracket_public_id;
};
