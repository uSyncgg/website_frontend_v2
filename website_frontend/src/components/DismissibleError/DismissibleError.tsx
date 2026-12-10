type DismissibleErrorProps = {
    message: string;
    onDismiss: () => void;
    className?: string;
    buttonClassName?: string;
};

// Callers pass their own styles because the same error sits in a page banner, a dialog and a list row.
export const DismissibleError = ({ message, onDismiss, className, buttonClassName }: DismissibleErrorProps) => (
    <div className={className} role="alert">
        <p>{message}</p>
        <button type="button" className={buttonClassName} onClick={onDismiss}>
            Dismiss
        </button>
    </div>
);
