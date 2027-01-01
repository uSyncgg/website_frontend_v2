import { HeaderImage } from 'components';

type EventHeaderProps = {
    event: { name: string; header_img: string; verified: boolean; header_img_is_default?: boolean } | null;
};

/** An Event Page's header, with the event's name unless its own Header Image shows. `event` is null while it loads. */
export const EventHeader = ({ event }: EventHeaderProps) => {
    if (!event) return <HeaderImage />;
    // The API doesn't say it of a League Parent, whose verified ones all have their own header.
    const showsOwnHeader = event.header_img_is_default === undefined ? event.verified : !event.header_img_is_default;
    return <HeaderImage imageUrl={event.header_img} title={showsOwnHeader ? undefined : event.name} />;
};
