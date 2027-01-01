import { createContext, useContext } from 'react';
import type { ConversionStart } from 'services/events';
import type { PublishProblem } from '../EventForm/publishProblems';
import type { Converting } from './useConversion';

/** For what only converting has. The steps it shares with posting use useEventFields and useEventSteps. */
export type OpenConversion = {
    /** What the listing says, before the host changes any of it. */
    start: ConversionStart;
    /** What uSync staff wrote about its fee and prize, which its page shows instead of them. */
    feeBullets: string[];
    whatIsWrong: PublishProblem[];
    converting: Converting;
    convert: () => Promise<void>;
};

export const ConversionContext = createContext<OpenConversion | null>(null);

export const useOpenConversion = (): OpenConversion => {
    const conversion = useContext(ConversionContext);
    if (!conversion) throw new Error('useOpenConversion must be used on the page that converts a listed event');
    return conversion;
};
