import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { useLocation } from 'react-router';
import type { StepName } from 'utils/eventFormUrl';
import { focusField } from './fields';
import type { Step } from './steps';

export type OpenStep = {
    step: Step;
    heading: RefObject<HTMLHeadingElement | null>;
    /** Asked after waiting for something, as they can have opened another step or left meanwhile. */
    isStillOpen: () => boolean;
    hasLeftForm: () => boolean;
};

/**
 * The step in the URL, or the first if this event doesn't have it. Moves to its heading, or to the field in the
 * URL, however it was opened: Next, a step's or field's link, or the back button.
 */
export const useOpenStep = (steps: Step[], stepName: StepName | null, onOpened: () => void): OpenStep => {
    const linkedField = useLocation().hash.slice(1);
    const heading = useRef<HTMLHeadingElement>(null);
    const openStep = useRef<StepName | null>(null);
    const step = steps.find(({ name }) => name === stepName) ?? steps[0];

    useEffect(() => {
        const previousStep = openStep.current;
        if (previousStep === step.name) return;
        openStep.current = step.name;
        onOpened();
        if (previousStep !== null && !(linkedField && focusField(linkedField))) heading.current?.focus();
    }, [onOpened, step.name, linkedField]);

    useEffect(
        () => () => {
            openStep.current = null;
        },
        [],
    );

    return {
        step,
        heading,
        isStillOpen: () => openStep.current === step.name,
        hasLeftForm: () => openStep.current === null,
    };
};
