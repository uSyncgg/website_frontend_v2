import type { ComponentProps, ReactNode } from 'react';
import { AddYourEventButton, BackButton, SeoData, VerifiedText } from 'components';
import { getLoadErrorMessage } from 'utils/apiError';
import '../../EventInformation.css';
import { EventHeader } from './EventHeader';
import { EventPageMessage } from './EventPageMessage';

type EventPageFrameProps = {
    type: 'lan' | 'league' | 'tournament';
    /** The type in the middle of a sentence. */
    typeName: string;
    /** What the page shows, once it's loaded. */
    event:
        | (NonNullable<ComponentProps<typeof EventHeader>['event']> & { seo_title: string; seo_description: string })
        | null;
    /** By its API name. */
    game: string | undefined;
    loading: boolean;
    error: unknown;
    canonicalPath: string;
    backPath: string;
    /** Only shown once the event is loaded. */
    children: ReactNode;
};

/** What every Event Page has around its information, and what it says while that loads or if it can't. */
export const EventPageFrame = ({
    type,
    typeName,
    event,
    game,
    loading,
    error,
    canonicalPath,
    backPath,
    children,
}: EventPageFrameProps) => (
    <div className="standardContainer">
        <SeoData title={event?.seo_title} description={event?.seo_description} canonicalPath={canonicalPath} />
        <EventHeader event={event} />
        <AddYourEventButton type={type} game={game} />

        {event?.verified && (
            <div className="verifiedContainer">
                <VerifiedText />
            </div>
        )}

        {loading ? (
            <EventPageMessage>Loading {typeName} info...</EventPageMessage>
        ) : error || !event ? (
            <EventPageMessage>
                {getLoadErrorMessage(error, `Unable to load this ${typeName} right now.`)}
            </EventPageMessage>
        ) : (
            children
        )}

        <div className="backButtonContainer">
            <BackButton path={backPath} />
        </div>
    </div>
);
