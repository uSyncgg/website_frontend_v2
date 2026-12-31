import styles from './ExternalButton.module.css';
import { Link, useLocation } from 'react-router';
import React from 'react';
import { trackJoinNowClick } from 'utils/analytics';

/**
 * @param {{
 *   path: string, title: string, inverted?: boolean, blank?: boolean, host?: string,
 *   quiet?: boolean, isJoin?: boolean,
 * }} props `quiet` is for a button that isn't the page's main one. `isJoin` counts its clicks as joining an event.
 */
export const ExternalButton = ({
    path,
    title,
    inverted = false,
    blank = false,
    host = undefined,
    quiet = false,
    isJoin = true,
}) => {
    const location = useLocation();
    const segments = location.pathname.split('/');
    const game = segments[1] === 'games' ? segments[2] : undefined;

    const standardLook = inverted ? styles.buttonInverted : styles.buttonStandard;
    const look = quiet ? styles.buttonQuiet : standardLook;

    return (
        <React.Fragment>
            <Link
                to={path}
                target={blank ? '_blank' : ''}
                className={styles.aWrapper}
                rel="nofollow"
                onClick={isJoin ? () => trackJoinNowClick(game, host, path) : undefined}
            >
                <button className={`${styles.button} ${look}`}>{title}</button>
            </Link>
        </React.Fragment>
    );
};
