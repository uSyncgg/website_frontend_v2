import { Link } from 'react-router';
import { ProfileCard } from 'components';
import { useAuth } from 'hooks';
import { useAsync } from 'hooks/useEvents';
import { useOwnListedEvents } from 'hooks/useOwnListedEvents';
import { useProfileEvents } from 'hooks/useProfileEvents';
import { bracketUrl, createEventUrl, editListedEventUrl, eventDashboardUrl, manageEventUrl } from 'routes/routePaths';
import { useHostEvents, useEnteredEvents } from 'services/brackets';
import { getMyTeams } from 'services/teams';
import { TeamCard } from 'components/Teams/TeamParts';
import teamStyles from 'components/Teams/Teams.module.css';
import { eventPageUrl } from 'utils/eventPageUrl';
import { EVENT_TYPES } from 'utils/hostEvents';
import { canPostEvents } from 'utils/profiles';
import { EVENT_STAGE_LABELS } from 'utils/eventStage';
import { formatDate } from 'utils/formatDate';
import { dateText, isEvent, LISTED_TYPE_LABELS } from 'utils/listedEvents';
import { EventRow } from './EventsCard';
import { initials } from './profileGames';
import styles from './Profile.module.css';

const hostedRow = (event) => ({
    id: event.id,
    name: event.name,
    about: [event.game, EVENT_TYPES[event.eventType] ?? 'Event', EVENT_STAGE_LABELS[event.stage]],
    startsAt: event.startsAt,
    when: formatDate(event.startsAt),
});

const listedRow = (event) => ({
    id: event.id,
    name: event.name,
    about: [event.game, LISTED_TYPE_LABELS[event.eventType], EVENT_STAGE_LABELS[event.stage]],
    startsAt: event.startsAt,
    when: dateText(event),
    note: 'Listed',
    ...(event.canEdit
        ? { url: editListedEventUrl(event.id), action: 'Edit' }
        : { url: eventPageUrl(event), action: 'View event' }),
});

// As both of the API's lists are: the latest start first, and before those the events without one.
const byLatestStart = (one, other) => {
    if (one.startsAt === null || other.startsAt === null) return (other.startsAt === null) - (one.startsAt === null);
    return Date.parse(other.startsAt) - Date.parse(one.startsAt);
};

// How many rows "Your events" shows before pointing to the Event Dashboard.
const OWNER_EVENTS_SHOWN = 5;

/**
 * "Your events", only on your own profile (never shown to anyone else): on a player profile the
 * events you're entered in, on a host or venue profile the events you run (it takes the place of
 * the public Events card there, with "+ Add event" on a host's). Listed events are on the host
 * profile, which is what they're posted from. Each row opens the event (the manage page for ones
 * you host, the edit page for listed ones), and the card links to the Event Dashboard. The League
 * Parents and platforms the profile runs follow as visitors see them, because owners can't manage
 * those yet.
 */
export const OwnerEventsCard = ({ profile }) => {
    const entered = useEnteredEvents().events;
    const hosted = useHostEvents().events;
    const hosting = profile.type !== 'player';
    const listed = useOwnListedEvents({ only: 'current', skip: !canPostEvents(profile) });
    const onProfile = useProfileEvents(profile.public_id, { skip: !hosting });
    // The API sends what has no dates first, so these are on its first page.
    const notEvents = onProfile.events.filter((listing) => !isEvent(listing));
    const rows = hosting
        ? [
              ...hosted
                  .filter((event) => event.hostProfile === profile.public_id)
                  .map((event) => ({
                      ...hostedRow(event),
                      url: manageEventUrl(event.id),
                      action: 'Manage',
                      note: `${event.signedUp} signed up`,
                  })),
              ...listed.events.map(listedRow),
          ].sort(byLatestStart)
        : entered.map((event) => ({
              ...hostedRow(event),
              url: bracketUrl(event.id),
              action: 'View event',
              note: `Entered as ${event.viewerEntrantName}`,
          }));
    const dashboardUrl = eventDashboardUrl(hosting ? 'hosting' : 'entered');

    return (
        <ProfileCard
            title={hosting ? "Events you're hosting" : "Events you're entered in"}
            action={
                <div className={styles.cardActions}>
                    {canPostEvents(profile) && (
                        <Link to={createEventUrl()} className={styles.cardAction}>
                            + Add event
                        </Link>
                    )}
                    <Link to={dashboardUrl} className={styles.cardAction}>
                        Event Dashboard
                    </Link>
                </div>
            }
        >
            {listed.error && <p className={styles.muted}>{listed.error}</p>}
            {rows.length === 0 ? (
                !listed.error &&
                !onProfile.loading &&
                !onProfile.error &&
                notEvents.length === 0 && (
                    <p className={styles.muted}>
                        {hosting ? "You aren't running any events yet." : "You aren't entered in any events yet."}
                    </p>
                )
            ) : (
                <div>
                    {rows.slice(0, OWNER_EVENTS_SHOWN).map(({ id, name, about, when, url, action, note }) => (
                        <div key={id} className={styles.game}>
                            <div className={styles.emblem}>{initials(name)}</div>
                            <div>
                                <div className={styles.eyebrow}>{about.filter(Boolean).join(' · ')}</div>
                                <div className={styles.gameName}>{name}</div>
                                <div className={styles.location}>
                                    {when} · {note}
                                </div>
                            </div>
                            {url && (
                                <Link to={url} className={styles.gameLink}>
                                    {action}
                                </Link>
                            )}
                        </div>
                    ))}
                    {rows.length > OWNER_EVENTS_SHOWN && (
                        <p className={styles.muted}>
                            <Link to={dashboardUrl}>
                                See all {listed.hasMore ? '' : `${rows.length} `}in your Event Dashboard
                            </Link>
                        </p>
                    )}
                </div>
            )}
            {notEvents.length > 0 && (
                <ul className={styles.eventList}>
                    {notEvents.map((listing) => (
                        <EventRow key={listing.id} event={listing} />
                    ))}
                </ul>
            )}
            {onProfile.error && (
                <p className={styles.muted}>Your League Parents and platforms can't be loaded right now.</p>
            )}
        </ProfileCard>
    );
};

/**
 * The owner's teams on their player profile: each team, their role on it and how many players
 * it has. Managing teams (invites, roles, deleting) lives on the Event Dashboard.
 */
export const OwnerTeamsCard = ({ profile }) => {
    const { session } = useAuth();
    const token = session?.access_token;
    const { data: teams } = useAsync(() => getMyTeams(token), [token], { skip: !token });
    // This profile's teams: the ones it runs, and (for a player) the ones it plays on.
    const mine = (teams ?? []).filter(
        (t) =>
            t.owner.public_id === profile.public_id ||
            (profile.type === 'player' && t.my_role && t.my_role !== 'owner'),
    );

    return (
        <ProfileCard
            title="Your teams"
            action={
                <Link to={eventDashboardUrl('teams')} className={styles.cardAction}>
                    Manage teams
                </Link>
            }
        >
            {mine.length === 0 ? (
                <p className={styles.muted}>
                    You aren't on a team yet. Create one or accept an invite from the Teams dashboard.
                </p>
            ) : (
                <div className={teamStyles.grid}>
                    {mine.map((team) => (
                        <TeamCard key={team.public_id} team={team} />
                    ))}
                </div>
            )}
        </ProfileCard>
    );
};

const ABOUT = {
    player: { title: 'About the player', empty: 'No bio yet.' },
    host: { title: 'About the host', empty: 'No description yet.' },
    venue: { title: 'About the venue', empty: 'No description yet.' },
    org: { title: 'About the organization', empty: 'No description yet.' },
};

/**
 * The About card, shaped by profile type: a player's bio; a host's organization and the kinds
 * of events it runs; a venue's description and how many locations it has. `action` is the
 * owner's Edit button.
 */
export const AboutCard = ({ profile, action }) => {
    const { title, empty } = ABOUT[profile.type];
    const details = profile.details ?? {};
    const locations = details.locations?.length ?? 0;

    return (
        <ProfileCard title={title} action={action}>
            {profile.type === 'host' && details.organization && (
                <div className={styles.fact}>
                    <span className={styles.eyebrow}>Organization</span>
                    <span className={styles.factValue}>{details.organization}</span>
                </div>
            )}
            {profile.type === 'venue' && locations > 0 && (
                <div className={styles.fact}>
                    <span className={styles.eyebrow}>Locations</span>
                    <span className={styles.factValue}>{locations}</span>
                </div>
            )}

            {profile.bio ? <p className={styles.bio}>{profile.bio}</p> : <p className={styles.muted}>{empty}</p>}

            {profile.type === 'host' && details.event_types?.length > 0 && (
                <div className={`${styles.tags} ${styles.aboutTags}`}>
                    {details.event_types.map((type) => (
                        <span key={type} className={styles.tag}>
                            {type}
                        </span>
                    ))}
                </div>
            )}
        </ProfileCard>
    );
};
