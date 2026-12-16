import { GAMES } from 'data/games';
import styles from './Profile.module.css';

// Profile game names come from the sign-up form ("CS 2", "Call of Duty", ...),
// so match them against the Game model loosely to pick up icons, links and slugs.
const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export const findGame = (name) =>
    GAMES.find((game) => normalize(game.name) === normalize(name) || normalize(game.apiName) === normalize(name));

export const initials = (name) =>
    name
        .split(/\s+/)
        .map((w) => w.charAt(0))
        .join('')
        .slice(0, 3)
        .toUpperCase();

const slugify = (name) =>
    name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

// A profile's games as { name, slug, genre, image, path }: the Game model's where uSync supports the
// game ("CS 2" -> Counter-Strike 2, cs2), otherwise the name as typed. The slug goes in stats URLs.
export const playerGames = (names = []) =>
    names.map((name) => {
        const entry = findGame(name);
        return {
            name: entry?.name ?? name,
            slug: entry?.slug ?? slugify(name),
            genre: entry?.genre,
            image: entry?.image,
            path: entry?.path,
        };
    });

export const gameEmblem = (game) => (
    <div className={styles.emblem}>{game.image ? <img src={game.image} alt="" /> : initials(game.name)}</div>
);
