import { useId } from 'react';
import type { ApiSchema } from 'types/api';
import { gameDisplayName, platformText } from 'utils/hostEvents';
import { regionsText, skillLevelsText } from 'utils/matchSettings';
import styles from './EventPage.module.css';

type MatchSettingsProps = {
    tournament: Pick<
        ApiSchema<'TournamentOut'>,
        'game' | 'game_title' | 'game_mode' | 'best_of' | 'platform' | 'regions' | 'skills'
    >;
};

/** How a tournament is played, leaving out what it doesn't say. */
export const MatchSettings = ({ tournament }: MatchSettingsProps) => {
    const titleId = useId();
    const { game, game_title, game_mode, best_of, platform, regions, skills } = tournament;
    const settings = [
        { label: 'Game', value: gameDisplayName({ game, gameTitle: game_title }) },
        { label: 'Game mode', value: game_mode },
        { label: 'Best of', value: best_of },
        { label: 'Platform', value: platformText(platform) },
        { label: 'Regions', value: regionsText(regions) },
        { label: 'Skill levels', value: skillLevelsText(skills) },
    ];
    return (
        <section className={styles.settings} aria-labelledby={titleId}>
            <h3 id={titleId} className={styles.settingsTitle}>
                Match settings
            </h3>
            <dl className={styles.settingsList}>
                {settings
                    .filter(({ value }) => value !== null && value !== '')
                    .map(({ label, value }) => (
                        <div key={label}>
                            <dt>{label}</dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
            </dl>
        </section>
    );
};
