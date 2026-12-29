import styles from './EventTypeImages.module.css';
import { Link } from 'react-router';
import React from 'react';
import onlineTournamentsBubble from 'assets/images/coming_soon/Online Tournaments Coming Soon Bubble (9.13.26).webp';

export const EventTypeImages = () => {
    return (
        <div>
            <div className={styles.imageEventContainer}>
                <Link to={'#'}>
                    <img src={onlineTournamentsBubble} alt="Online Tournaments" />
                </Link>
            </div>
        </div>
    );
};
