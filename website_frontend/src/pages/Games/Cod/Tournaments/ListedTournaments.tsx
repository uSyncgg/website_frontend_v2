import { FaRegClock, FaTrophy, FaUsers } from 'react-icons/fa';
import { Link } from 'react-router';
import section from 'components/HostedEvents/HostedEvents.module.css';
import card from 'components/TournamentCard/TournamentCard.module.css';
import { useListedTournaments } from 'hooks';
import { costLines } from 'pages/Games/Shared/EventPage/costLines';
import { tournamentUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import { EVENT_STAGE_LABELS } from 'utils/eventStage';
import { viewerStart } from 'utils/tournamentTimes';

type ListedTournament = ApiSchema<'ListedTournamentOut'>;

/**
 * A game's current listed tournaments, soonest first. The page's filters don't apply to it. Shows nothing without
 * any, or when they can't be loaded: the page has other tournaments to show.
 */
export const ListedTournaments = ({ game }: { game: string }) => {
    const { data: tournaments } = useListedTournaments(game);
    if (!tournaments?.length) return null;

    return (
        <section className={section.section} aria-labelledby="listed-tournaments-title">
            <h2 id="listed-tournaments-title" className={section.title}>
                Listed on uSync
            </h2>
            {tournaments.map((tournament) => (
                <ListedTournamentCard key={tournament.event_id} tournament={tournament} />
            ))}
        </section>
    );
};

const ListedTournamentCard = ({ tournament }: { tournament: ListedTournament }) => {
    const { name, path, stage, starts_at, team_size } = tournament;
    return (
        <div className={`${card.tournamentCard} ${section.card}`}>
            <div className={card.hostTile} aria-hidden="true">
                <span>
                    <FaTrophy size={24} />
                </span>
            </div>

            <div className={card.cardInfo}>
                <h3 className={card.cardTitle}>
                    {/* Its link covers the whole card (see .cardLink). */}
                    <Link to={tournamentUrl(path)} className={section.cardLink}>
                        {name}
                    </Link>
                    {/* The list leaves out past and cancelled ones, so "Upcoming" would only repeat what being listed says. */}
                    {stage === 'underway' && (
                        <span className={`${section.stage} ${section.live}`}>{EVENT_STAGE_LABELS.underway}</span>
                    )}
                </h3>
                <div className={card.metaRow}>
                    <span className={card.metaTime}>
                        <FaRegClock /> {viewerStart(starts_at)}
                    </span>
                    {team_size && (
                        <span className={card.metaItem}>
                            <FaUsers /> {team_size}
                        </span>
                    )}
                </div>
                <div className={card.metaRow}>
                    {costLines(tournament).map((line) => (
                        <span key={line} className={card.metaItem}>
                            {line}
                        </span>
                    ))}
                </div>
            </div>

            <div className={card.cardActions}>
                <span className={card.tournamentButton} aria-hidden="true">
                    View event
                </span>
            </div>
        </div>
    );
};
