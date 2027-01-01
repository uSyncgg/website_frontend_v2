/** "Sat, Nov 28, 8:00 PM", in the viewer's own timezone. */
export const formatDate = (iso: string): string =>
    new Date(iso).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
