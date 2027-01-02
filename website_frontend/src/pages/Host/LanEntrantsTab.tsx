import { useMemo } from 'react';
import { fetchEvent, isBeforeLive, type HostedEvent } from 'services/brackets';
import { lanEntrantRequests } from 'services/lanBrackets';
import { LanEntrantList } from './LanEntrantList';
import styles from './Host.module.css';

// The manage page's Entrants tab for a listed LAN's bracket, whose teams come from its passes.

export const LanEntrantsTab = ({ event }: { event: HostedEvent }) => {
    const requests = useMemo(() => lanEntrantRequests(event.id), [event.id]);
    return (
        <section className={styles.card} aria-label="Entrants">
            <h2 className={styles.sectionTitle}>Entrants</h2>
            <p className={styles.blurb}>
                Teams with a paid pass join automatically until the bracket is published. Add teams that paid another
                way by hand, and exclude a team that isn&apos;t playing. Excluding one doesn&apos;t refund its pass.
            </p>
            {/* Loaded again when it's published or reset elsewhere, as that locks or unlocks them. */}
            <LanEntrantList
                key={String(isBeforeLive(event))}
                requests={requests}
                // Seeding and the tab's count use the event's entrants.
                onChanged={() => void fetchEvent(event.id)}
            />
        </section>
    );
};
