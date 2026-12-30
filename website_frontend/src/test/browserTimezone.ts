// The machine running the tests can be anywhere.
export const inBrowserTimezone = (timezone: string) => {
    const options = new Intl.DateTimeFormat('en-US', { timeZone: timezone }).resolvedOptions();
    jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue(options);
};
